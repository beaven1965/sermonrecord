// This runs on Netlify's servers, not in the visitor's browser.
// It holds the real PayMongo secret key (set as an Environment Variable
// in Netlify) so it's never visible to anyone using the app.
//
// What it does: creates a PayMongo "Checkout Session" — a payment page
// hosted by PayMongo itself — and hands back the URL to send the visitor to.
// We never touch card numbers ourselves; PayMongo's page handles that.

// ✏️  Prices: ₱149 = Premium for 60 days · ₱100 = Premium for 40 days (the minimum reload).
// verify-payment.js and verify-payment-by-id.js read the amount paid to choose the days.
const PLANS = {
  load:   { pesos: 149, name: 'Sermon Recorder Premium (60 days)', description: 'Sermon Recorder Premium — 60 days, one-time payment, no auto-renewal' },
  reload: { pesos: 100, name: 'Sermon Recorder Premium reload (40 days)', description: 'Sermon Recorder Premium reload — 40 days, one-time payment, no auto-renewal' }
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const secretKey = process.env.PAYMONGO_SECRET_KEY;
    if (!secretKey) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Server is not configured with a PayMongo key yet.' }) };
    }

    // Figure out this site's own web address, so PayMongo knows where to
    // send the visitor back to after they pay (works on the live site).
    const origin = event.headers.origin || ('https://' + event.headers.host);

    let chosen = 'load';
    try { if (JSON.parse(event.body || '{}').plan === 'reload') chosen = 'reload'; } catch (e) {}
    const plan = PLANS[chosen];

    const res = await fetch('https://api.paymongo.com/v2/checkout_sessions', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(secretKey + ':').toString('base64'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          attributes: {
            line_items: [
              {
                name: plan.name,
                amount: plan.pesos * 100, // PayMongo expects centavos
                currency: 'PHP',
                quantity: 1
              }
            ],
            payment_method_types: process.env.PAYMONGO_CARD === 'on' ? ['card', 'gcash', 'qrph'] : ['gcash', 'qrph'],   // cards: add PAYMONGO_CARD = on in Netlify when PayMongo approves them
            success_url: origin + '/?paid=success',
            cancel_url: origin + '/?paid=cancelled',
            description: plan.description,
            metadata: { app: 'sermonrecord', plan: chosen },
            send_email_receipt: true
          }
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        statusCode: 502,
        body: JSON.stringify({ error: 'Could not start checkout (' + res.status + ').', detail: errText })
      };
    }

    const data = await res.json();
    const checkoutUrl = data && data.data && data.data.attributes && data.data.attributes.checkout_url;
    if (!checkoutUrl) {
      return { statusCode: 502, body: JSON.stringify({ error: 'PayMongo did not return a checkout link.' }) };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkout_url: checkoutUrl, session_id: data.data.id })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
