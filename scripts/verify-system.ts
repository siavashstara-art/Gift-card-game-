import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_URL = process.env.VERIFY_BASE_URL || 'http://127.0.0.1:3000';

async function runIsolatedDbTests(): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'takgame-audit-'));
  const tmpDbPath = path.join(tmpDir, 'audit-store.db');
  process.env.SQLITE_DB_PATH = tmpDbPath;

  const dbMod = await import('../server/db.js');
  dbMod.initDatabase();

  try {
    // 1. Atomic stock lock verification (1 item in stock -> 2nd claim must throw OUT_OF_STOCK)
    const pInfo = dbMod.db
      .prepare(
        `INSERT INTO products (slug, title, category, product_type, supplier_code, game_name, price_toman, cost_toman)
         VALUES ('audit-stock-test', 'اکانت تست ممیزی', 'ACCOUNT', 'STOCK_ACCOUNT', 'TEST', 'Test', 100000, 80000)`
      )
      .run();
    const productId = Number(pInfo.lastInsertRowid);

    dbMod.db
      .prepare(
        `INSERT INTO stock_accounts (product_id, credential_payload, cost_toman, status)
         VALUES (?, 'user@test.local | Pass123', 80000, 'AVAILABLE')`
      )
      .run(productId);

    const firstClaim = dbMod.claimAndLockStockAccount(productId, 'ORD-AUDIT-1', 80000);
    assert.equal(firstClaim.remainingStock, 0);

    assert.throws(
      () => dbMod.claimAndLockStockAccount(productId, 'ORD-AUDIT-2', 80000),
      /OUT_OF_STOCK/
    );

    // 2. Atomic order fulfillment lock (concurrent acquisition prevention)
    const order = dbMod.createOrder({
      productId: 1,
      channel: 'WEB',
      customerName: 'کاربر آزمایشی',
      customerContact: '09120001122',
      referralCode: 'TKG-AMIR91',
    });

    const lock1 = dbMod.acquireOrderForFulfillment(order.id, 'REF-1');
    assert.equal(lock1.status, 'ACQUIRED');

    const lock2 = dbMod.acquireOrderForFulfillment(order.id, 'REF-2');
    assert.equal(lock2.status, 'IN_PROGRESS');

    // 3. Idempotent referral crediting per orderId + self-referral guard
    const beforeMember = dbMod.getClubMemberByLookup('TKG-AMIR91')!;
    dbMod.creditOrderReferralAndMembership({
      orderId: order.id,
      customerName: order.customer_name,
      customerContact: order.customer_contact,
      referralCode: order.referral_code,
    });
    dbMod.creditOrderReferralAndMembership({
      orderId: order.id,
      customerName: order.customer_name,
      customerContact: order.customer_contact,
      referralCode: order.referral_code,
    });
    const afterMember = dbMod.getClubMemberByLookup('TKG-AMIR91')!;
    assert.equal(afterMember.qualified_referrals, beforeMember.qualified_referrals + 1);

    // Self-referral attempt via second order must not inflate own qualified_referrals
    const buyer = dbMod.getClubMemberByLookup('09120001122')!;
    const selfOrder = dbMod.createOrder({
      productId: 1,
      channel: 'WEB',
      customerName: 'کاربر آزمایشی',
      customerContact: '09120001122',
      referralCode: buyer.referral_code,
    });
    dbMod.creditOrderReferralAndMembership({
      orderId: selfOrder.id,
      customerName: selfOrder.customer_name,
      customerContact: selfOrder.customer_contact,
      referralCode: buyer.referral_code,
    });
    const buyerAfter = dbMod.getClubMemberByLookup('09120001122')!;
    assert.equal(buyerAfter.qualified_referrals, 0);

    // 4. Contact masking verification
    const masked = dbMod.maskContact('09123456789');
    assert.equal(masked, '09***89');
    assert.equal(dbMod.maskContact('abc'), '****');

    // 5. Daily check-in habit & same-day idempotency
    const checkinMember = dbMod.registerOrGetClubMember({
      memberName: 'بازیکن روزانه',
      contact: '09121112233',
    });
    const expBeforeCheckin = checkinMember.exp_points;
    const firstCheckin = dbMod.performDailyCheckin('09121112233');
    assert.equal(firstCheckin.alreadyCheckedIn, false);
    assert.equal(firstCheckin.earnedExp, dbMod.XP_PER_DAILY_CHECKIN);
    assert.equal(firstCheckin.member.exp_points, expBeforeCheckin + dbMod.XP_PER_DAILY_CHECKIN);
    assert.equal(firstCheckin.member.checked_in_today, true);

    const repeatCheckin = dbMod.performDailyCheckin('09121112233');
    assert.equal(repeatCheckin.alreadyCheckedIn, true);
    assert.equal(repeatCheckin.earnedExp, 0);
    assert.equal(repeatCheckin.member.exp_points, firstCheckin.member.exp_points);

    // 6. $1 USD purchase EXP math (150,000 Toman = 2 USD units -> +20 EXP)
    const expPurchaseOrder = dbMod.createOrder({
      productId: 1,
      channel: 'WEB',
      customerName: 'بازیکن روزانه',
      customerContact: '09121112233',
    });
    dbMod.creditOrderReferralAndMembership({
      orderId: expPurchaseOrder.id,
      customerName: expPurchaseOrder.customer_name,
      customerContact: expPurchaseOrder.customer_contact,
      amountPaid: 150000,
    });
    const afterUsdOrder = dbMod.getClubMemberByLookup('09121112233')!;
    assert.equal(afterUsdOrder.exp_points, firstCheckin.member.exp_points + 20);

    // 7. Community blog submission -> admin publish -> +40 EXP & public PII redaction
    const submittedPost = dbMod.submitBlogPost({
      authorName: 'بازیکن روزانه',
      authorContact: '09121112233',
      gameOrTeam: 'تیم AbleCity Squad',
      title: 'هماهنگی عالی در تورنمنت کالاف دیوتی',
      content: 'تجربه بازی تیمی ما با تاکتیک چرخش سریع در نقشه و مدیریت منابع تیمی بسیار عالی بود.',
    });
    assert.equal(submittedPost.status, 'PENDING');

    const moderated = dbMod.moderateBlogPost({
      postId: submittedPost.id,
      status: 'PUBLISHED',
    });
    assert.equal(moderated.post?.status, 'PUBLISHED');
    assert.equal(moderated.expGrantedToMember, true);

    const afterBlogPublish = dbMod.getClubMemberByLookup('09121112233')!;
    assert.equal(afterBlogPublish.exp_points, afterUsdOrder.exp_points + dbMod.XP_PER_PUBLISHED_BLOG);

    const publicPosts = dbMod.getPublishedBlogPosts(20);
    const publishedMatch = publicPosts.find((p) => p.id === submittedPost.id);
    assert.ok(publishedMatch);
    assert.equal('author_contact' in publishedMatch, false);

    // 8. Separate $1 purchase reward points ($25 -> 100k discount, $50 -> 1 fair sellback slot)
    assert.equal(afterBlogPublish.reward_points, 20);
    assert.equal(afterBlogPublish.total_usd_spent, 2);
    assert.equal(afterBlogPublish.available_sellback_slots, 0);

    // Not enough points yet -> reject redemption
    assert.throws(
      () =>
        dbMod.redeemMemberRewardPoints({
          query: '09121112233',
          mode: 'DISCOUNT_CODE',
        }),
      /۲۵۰/
    );

    // Simulate completing a $48 purchase (3,600,000 Toman) -> total_usd_spent = 50, reward_points = 500
    const bigOrder = dbMod.createOrder({
      productId: 1,
      channel: 'WEB',
      customerName: 'بازیکن روزانه',
      customerContact: '09121112233',
    });
    dbMod.creditOrderReferralAndMembership({
      orderId: bigOrder.id,
      customerName: bigOrder.customer_name,
      customerContact: bigOrder.customer_contact,
      amountPaid: 3600000,
    });
    const after50Usd = dbMod.getClubMemberByLookup('09121112233')!;
    assert.equal(after50Usd.total_usd_spent, 50);
    assert.equal(after50Usd.reward_points, 500);
    assert.equal(after50Usd.available_sellback_slots, 1);

    // Redeem 250 reward_points -> 100,000 Toman discount code
    const redeemed = dbMod.redeemMemberRewardPoints({
      query: '09121112233',
      mode: 'DISCOUNT_CODE',
    });
    assert.equal(redeemed.member.reward_points, 250);
    assert.equal(redeemed.voucher.amount_toman, 100000);

    // Apply voucher on order (1,480,000 -> 1,380,000) & verify single-use lock
    const discountedOrder = dbMod.createOrder({
      productId: 1,
      channel: 'WEB',
      customerName: 'بازیکن روزانه',
      customerContact: '09121112233',
      discountCode: redeemed.voucher.code,
    });
    assert.equal(discountedOrder.discount_amount, 100000);
    assert.equal(discountedOrder.amount_paid, 1380000);

    assert.throws(
      () =>
        dbMod.createOrder({
          productId: 1,
          channel: 'WEB',
          customerName: 'بازیکن روزانه',
          customerContact: '09121112233',
          discountCode: redeemed.voucher.code,
        }),
      /معتبر نیست/
    );

    // Reject sellback for non-API_TOPUP (STOCK_ACCOUNT) item (system-supported codes only rule)
    assert.throws(
      () =>
        dbMod.submitGiftcardSellback({
          query: '09121112233',
          productId,
          codePayload: 'TEST-CODE-999999',
          payoutMethod: '6037997599999999',
        }),
      /فقط کدها/
    );

    // Submit valid $50 sellback for active API_TOPUP catalog item -> consumes 1 slot
    const sellbackRes = dbMod.submitGiftcardSellback({
      query: '09121112233',
      productId: 1,
      codePayload: 'STEAM-AUDIT-GIFT-2026',
      payoutMethod: '6037997599999999',
    });
    assert.equal(sellbackRes.member.available_sellback_slots, 0);

    // Second sellback fails while slots == 0
    assert.throws(
      () =>
        dbMod.submitGiftcardSellback({
          query: '09121112233',
          productId: 1,
          codePayload: 'STEAM-AUDIT-GIFT-2027',
          payoutMethod: '6037997599999999',
        }),
      /(50|۵۰) دلار خرید/
    );

    // Reject sellback -> restores 1 slot cleanly
    const rejectedSellback = dbMod.moderateGiftcardSellback({
      sellbackId: sellbackRes.sellback.id,
      status: 'REJECTED',
      adminNote: 'کد آزمایشی',
    });
    assert.equal(rejectedSellback?.status, 'REJECTED');
    const afterRejectMember = dbMod.getClubMemberByLookup('09121112233')!;
    assert.equal(afterRejectMember.available_sellback_slots, 1);

    console.log(
      'PASS [DB]: Atomic stock lock, order fulfillment CAS, idempotent referral, daily EXP check-in, $1 reward points, 100k voucher lock, $50 sellback slots, blog publish EXP, and PII redaction verified.'
    );
  } finally {
    dbMod.db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function runLiveHttpTests(): Promise<void> {
  // 1. Health check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = (await healthRes.json()) as { ok: boolean; db: string };
  assert.equal(health.ok, true);
  assert.equal(health.db, 'sqlite-wal');
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');

  // 2. Unauthenticated admin boundary
  const adminRes = await fetch(`${BASE_URL}/api/admin/overview`);
  assert.equal(adminRes.status, 401);

  // 3. Public catalog hides internal cost & supplier code
  const prodRes = await fetch(`${BASE_URL}/api/products`);
  assert.equal(prodRes.status, 200);
  const prodData = (await prodRes.json()) as { products: Array<Record<string, unknown>> };
  assert.ok(Array.isArray(prodData.products) && prodData.products.length > 0);
  for (const p of prodData.products) {
    assert.equal('cost_toman' in p, false);
    assert.equal('supplier_code' in p, false);
  }

  // 4. Parameterized query protection against SQL injection payload
  const sqliRes = await fetch(
    `${BASE_URL}/api/club/member?q=${encodeURIComponent("' OR '1'='1")}`
  );
  assert.equal(sqliRes.status, 404);

  // 5. Reject unauthorized payment webhook without valid token/HMAC
  const webhookRes = await fetch(`${BASE_URL}/webhook/payment-success`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: 'ORD-NONEXISTENT',
      amountPaid: 1000,
      checkoutToken: 'tampered.token',
    }),
  });
  assert.equal(webhookRes.status, 401);

  // 6. Malformed JSON returns clean 400 JSON without stack trace
  const badJsonRes = await fetch(`${BASE_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  });
  assert.equal(badJsonRes.status, 400);
  const badJsonBody = await badJsonRes.text();
  assert.equal(badJsonBody.includes('SyntaxError'), false);

  // 7. Android Digital Asset Links valid structure
  const assetLinksRes = await fetch(`${BASE_URL}/.well-known/assetlinks.json`);
  assert.equal(assetLinksRes.status, 200);
  const assetLinks = (await assetLinksRes.json()) as Array<{ target?: { package_name?: string } }>;
  assert.ok(Array.isArray(assetLinks) && assetLinks.length > 0 && assetLinks[0].target?.package_name);

  // 8. Community blog public listing hides author_contact & admin blog endpoints enforce 401
  const blogListRes = await fetch(`${BASE_URL}/api/blog/posts`);
  assert.equal(blogListRes.status, 200);
  const blogListData = (await blogListRes.json()) as { posts: Array<Record<string, unknown>> };
  assert.ok(Array.isArray(blogListData.posts) && blogListData.posts.length > 0);
  for (const post of blogListData.posts) {
    assert.equal('author_contact' in post, false);
  }

  const adminBlogRes = await fetch(`${BASE_URL}/api/admin/blog`);
  assert.equal(adminBlogRes.status, 401);

  const invalidBlogPostRes = await fetch(`${BASE_URL}/api/blog/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      authorName: 'A',
      gameOrTeam: 'B',
      title: 'C',
      content: 'short',
    }),
  });
  assert.equal(invalidBlogPostRes.status, 400);

  // 9. Rewards admin gate (401) & voucher validate missing code (404)
  const adminRewardsRes = await fetch(`${BASE_URL}/api/admin/rewards`);
  assert.equal(adminRewardsRes.status, 401);

  const missingVoucherRes = await fetch(`${BASE_URL}/api/club/vouchers/validate?code=OFF100K-INVALID`);
  assert.equal(missingVoucherRes.status, 404);

  console.log(
    'PASS [HTTP]: Health, Admin 401 gates (overview/blog/rewards), Catalog & Blog PII redaction, SQLi safety, Webhook 401, Clean JSON errors, and TWA AssetLinks verified.'
  );
}

async function main() {
  await runIsolatedDbTests();
  await runLiveHttpTests();
}

main().catch((err) => {
  console.error('AUDIT VERIFICATION FAILED:', err);
  process.exit(1);
});
