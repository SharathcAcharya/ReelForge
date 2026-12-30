import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import { BILLING_PLANS, getPurchasablePlan } from "../lib/billing/plans";
import { getPaymentFulfillmentDecision, fulfillCapturedPayment } from "../lib/payments/fulfill";
import { verifyRazorpaySignature, verifyRazorpayWebhookSignature } from "../lib/payments/razorpay";
import { claimProcessingJob, createJobClaimFilter } from "../lib/pipeline/jobClaim";
import { reserveQuota } from "../lib/billing/quota";
import { validateVideoUpload } from "../lib/video/uploadValidation";
import { signYouTubeOAuthState, verifyYouTubeOAuthState } from "../lib/auth/youtubeState";
import dbConnect from "../lib/mongodb";
import { Job } from "../models/Job";
import { Payment } from "../models/Payment";
import { User } from "../models/User";
import { Video } from "../models/Video";

const testMongoUri = process.env.MONGODB_TEST_URI;

 test("canonical plans are the source for purchasable credit packs", () => {
  assert.equal(getPurchasablePlan("PRO_20")?.amountPaise, 99900);
  assert.equal(getPurchasablePlan("PRO_50")?.credits, 50);
  assert.equal(getPurchasablePlan("FREE"), undefined);
  assert.equal(BILLING_PLANS.FREE.credits, 2);
});

test("OAuth state is signed, unexpired, and tamper evident", () => {
  process.env.OAUTH_STATE_SECRET = crypto.randomBytes(32).toString("base64url");
  const state = signYouTubeOAuthState({ firebaseUID: "test-user", nonce: "test-nonce", expiresAt: Date.now() + 60_000 });
  assert.equal(verifyYouTubeOAuthState(state)?.firebaseUID, "test-user");
  assert.equal(verifyYouTubeOAuthState(`${state}tampered`), null);
  const expired = signYouTubeOAuthState({ firebaseUID: "test-user", nonce: "old-nonce", expiresAt: Date.now() - 1 });
  assert.equal(verifyYouTubeOAuthState(expired), null);
});

test("Razorpay signatures validate against HMAC and reject malformed input", () => {
  const secret = crypto.randomBytes(32).toString("hex");
  process.env.RAZORPAY_KEY_SECRET = secret;
  process.env.RAZORPAY_WEBHOOK_SECRET = secret;
  const paymentSignature = crypto.createHmac("sha256", secret).update("order|payment").digest("hex");
  const webhookBody = JSON.stringify({ event: "payment.captured" });
  const webhookSignature = crypto.createHmac("sha256", secret).update(webhookBody).digest("hex");
  assert.equal(verifyRazorpaySignature("order", "payment", paymentSignature), true);
  assert.equal(verifyRazorpaySignature("order", "payment", "bad"), false);
  assert.equal(verifyRazorpayWebhookSignature(webhookBody, webhookSignature), true);
  assert.equal(verifyRazorpayWebhookSignature(webhookBody, "bad"), false);
});

test("payment fulfillment is idempotent by stored payment state", () => {
  assert.equal(getPaymentFulfillmentDecision("created"), "fulfill");
  assert.equal(getPaymentFulfillmentDecision("successful"), "already-fulfilled");
  assert.equal(getPaymentFulfillmentDecision("failed"), "reject");
});

test("upload validation rejects unsupported types and oversized payloads", () => {
  assert.equal(validateVideoUpload("video/mp4", 1024, 2048), null);
  assert.equal(validateVideoUpload("application/x-msdownload", 1024, 2048), "Invalid video type");
  assert.equal(validateVideoUpload("video/mp4", 4096, 2048), "Invalid video size");
  assert.equal(validateVideoUpload("video/mp4", 0, 2048), "Invalid video size");
});

test("job claim filter allows ready or stale jobs only", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  const filter = createJobClaimFilter("507f1f77bcf86cd799439011", now, 3);
  assert.equal(filter._id, "507f1f77bcf86cd799439011");
  assert.equal(filter.$or[0].status, "PENDING");
  assert.equal(filter.$or[1].status, "PROCESSING");
  assert.equal(filter.$or[1].attempts.$lt, 3);
});

test("quota reservation is atomic and bounded", { skip: !testMongoUri }, async () => {
  process.env.MONGODB_URI = testMongoUri;
  await dbConnect();
  const firebaseUID = `quota-test-${crypto.randomUUID()}`;
  const user = await User.create({ firebaseUID, email: `${firebaseUID}@example.test`, plan: "FREE" });
  try {
    const results = await Promise.all([reserveQuota(user._id), reserveQuota(user._id), reserveQuota(user._id)]);
    assert.equal(results.filter(Boolean).length, 2);
    assert.equal(await User.countDocuments({ _id: user._id, lifetimeFreeReelsUsed: 2, activeJobs: 2 }), 1);
  } finally {
    await User.deleteOne({ _id: user._id });
  }
});

test("concurrent worker claims grant one lease", { skip: !testMongoUri }, async () => {
  process.env.MONGODB_URI = testMongoUri;
  await dbConnect();
  const firebaseUID = `claim-test-${crypto.randomUUID()}`;
  const user = await User.create({ firebaseUID, email: `${firebaseUID}@example.test`, plan: "FREE" });
  const video = await Video.create({ userId: user._id, originalFileUrl: "https://res.cloudinary.com/test/video/upload/test.mp4" });
  const job = await Job.create({ userId: user._id, videoId: video._id, type: "VIDEO_PROCESSING", status: "PENDING", availableAt: new Date(), quotaReservation: "FREE" });
  try {
    const claims = await Promise.all([
      claimProcessingJob(job._id.toString(), 3, 60_000),
      claimProcessingJob(job._id.toString(), 3, 60_000),
    ]);
    assert.equal(claims.filter(Boolean).length, 1);
  } finally {
    await Job.deleteOne({ _id: job._id });
    await Video.deleteOne({ _id: video._id });
    await User.deleteOne({ _id: user._id });
  }
});

test("payment fulfillment grants credits once", { skip: !testMongoUri }, async () => {
  process.env.MONGODB_URI = testMongoUri;
  await dbConnect();
  process.env.RAZORPAY_KEY_SECRET ||= crypto.randomBytes(32).toString("hex");
  const firebaseUID = `payment-test-${crypto.randomUUID()}`;
  const user = await User.create({ firebaseUID, email: `${firebaseUID}@example.test`, plan: "FREE", credits: 0 });
  const orderId = `order_${crypto.randomUUID()}`;
  const paymentId = `pay_${crypto.randomUUID()}`;
  await Payment.create({ userId: user._id, razorpayOrderId: orderId, amount: BILLING_PLANS.PRO_20.amountPaise, currency: BILLING_PLANS.PRO_20.currency, plan: BILLING_PLANS.PRO_20.id, status: "created" });
  try {
    assert.equal(await fulfillCapturedPayment({ orderId, paymentId, amount: BILLING_PLANS.PRO_20.amountPaise, currency: BILLING_PLANS.PRO_20.currency, firebaseUID }), true);
    assert.equal(await fulfillCapturedPayment({ orderId, paymentId, amount: BILLING_PLANS.PRO_20.amountPaise, currency: BILLING_PLANS.PRO_20.currency, firebaseUID }), false);
    const refreshedUser = await User.findById(user._id).select("credits plan");
    assert.equal(refreshedUser?.credits, BILLING_PLANS.PRO_20.credits);
    assert.equal(refreshedUser?.plan, "PRO");
  } finally {
    await Payment.deleteOne({ razorpayOrderId: orderId });
    await User.deleteOne({ _id: user._id });
  }
});
