const express = require("express");
const cors = require("cors");
const Stripe = require("stripe");
const path = require("path");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5500;

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error("Missing STRIPE_SECRET_KEY in environment.");
  process.exit(1);
}

const stripe = Stripe(stripeSecretKey);

app.use(cors());
app.use(express.json());

const appRoot = path.resolve(__dirname, "..");
app.use(express.static(appRoot));

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Bondor Stripe Server",
      version: "1.0.0",
      description: "Local Stripe Checkout API for Bondor."
    },
    servers: [{ url: `http://localhost:${PORT}` }],
    tags: [
      { name: "Health", description: "Service health endpoints." },
      { name: "Checkout", description: "Stripe checkout endpoints." },
      { name: "Docs", description: "API documentation endpoints." },
      { name: "Pages", description: "Frontend pages." }
    ]
  },
  apis: [__filename]
});

app.use(
  "/swagger",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    swaggerOptions: {
      tagsSorter: (a, b) => {
        const order = ["Pages", "Health", "Checkout", "Docs"];
        const name = (v) => (typeof v === "string" ? v : v?.name);
        return order.indexOf(name(a)) - order.indexOf(name(b));
      },
      operationsSorter: (a, b) => {
        const pathOrder = a.get("path").localeCompare(b.get("path"));
        if (pathOrder !== 0) return pathOrder;
        const order = { get: 1, post: 2, put: 3, delete: 4, patch: 5 };
        return order[a.get("method")] - order[b.get("method")];
      }
    }
  })
);

/**
 * @openapi
 * /swagger.json:
 *   get:
 *     tags:
 *       - Docs
 *     summary: OpenAPI JSON document.
 *     responses:
 *       "200":
 *         description: OpenAPI JSON.
 */
app.get("/swagger.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

/**
 * @openapi
 * /swagger:
 *   get:
 *     tags:
 *       - Docs
 *     summary: Swagger UI.
 *     responses:
 *       "200":
 *         description: Swagger UI page.
 */
// Swagger UI is served by swagger-ui-express middleware.

/**
 * @openapi
 * /redoc:
 *   get:
 *     tags:
 *       - Docs
 *     summary: ReDoc UI.
 *     responses:
 *       "200":
 *         description: ReDoc page.
 */
app.get("/redoc", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
  <head>
    <title>Bondor API Docs</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>body{margin:0;padding:0}</style>
  </head>
  <body>
    <redoc spec-url="/swagger.json"></redoc>
    <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
  </body>
</html>
  `);
});

/**
 * @openapi
 * /health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Health check.
 *     responses:
 *       "200":
 *         description: Service is up.
 */
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

function normalizeAmount(price) {
  const amount = Math.round(Number(price) * 100);
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  return amount;
}

async function handleCheckout(req, res) {
  try {
    const { items, productId, name, description, price, image, origin } = req.body || {};

    const safeOrigin =
      typeof origin === "string" && origin.startsWith("http")
        ? origin
        : `http://localhost:${PORT}`;

    const currency = process.env.STRIPE_CURRENCY || "usd";
    let lineItems = [];

    if (Array.isArray(items) && items.length) {
      lineItems = items.map((item) => {
        const itemName = item.name || "Item";
        const itemDesc = item.description || "";
        const qty = Number(item.quantity || item.qty || 1);
        const amount = normalizeAmount(item.price);

        if (!Number.isFinite(qty) || qty <= 0 || !amount) {
          throw new Error("Invalid cart item.");
        }

        const imageUrl = typeof item.image === "string" && item.image.startsWith("http")
          ? item.image
          : "";

        return {
          quantity: qty,
          price_data: {
            currency,
            unit_amount: amount,
            product_data: {
              name: itemName,
              description: itemDesc,
              images: imageUrl ? [imageUrl] : []
            }
          }
        };
      });
    } else {
      if (!productId || !name || price == null) {
        return res.status(400).json({ error: "Missing product data." });
      }

      // TODO: For production, fetch price from your server/database instead of the client.
      const amount = normalizeAmount(price);
      if (!amount) {
        return res.status(400).json({ error: "Invalid price." });
      }

      lineItems = [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: amount,
            product_data: {
              name,
              description: description || "",
              images: image ? [image] : []
            }
          }
        }
      ];
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      success_url: `${safeOrigin}/payment-success.html`,
      cancel_url: `${safeOrigin}/payment-cancel.html`
    });

    res.json({ sessionId: session.id });
  } catch (err) {
    console.error(err);
    if (err.message === "Invalid cart item.") {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: "Failed to create checkout session." });
  }
}

/**
 * @openapi
 * /checkout:
 *   post:
 *     tags:
 *       - Checkout
 *     summary: Create a Stripe Checkout Session for a product (primary endpoint).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *                 description: Cart items for checkout (preferred).
 *                 items:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     description:
 *                       type: string
 *                     price:
 *                       type: number
 *                     image:
 *                       type: string
 *                     quantity:
 *                       type: number
 *                     type:
 *                       type: string
 *               productId:
 *                 type: string
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               image:
 *                 type: string
 *               origin:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Stripe Checkout Session created.
 *       "400":
 *         description: Invalid request.
 *       "500":
 *         description: Server error.
 */
app.post("/checkout", handleCheckout);

/**
 * @openapi
 * /create-checkout-session:
 *   post:
 *     tags:
 *       - Checkout
 *     summary: Legacy alias of /checkout.
 *     deprecated: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *                 description: Cart items for checkout (preferred).
 *                 items:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     description:
 *                       type: string
 *                     price:
 *                       type: number
 *                     image:
 *                       type: string
 *                     quantity:
 *                       type: number
 *                     type:
 *                       type: string
 *               productId:
 *                 type: string
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               image:
 *                 type: string
 *               origin:
 *                 type: string
 *     responses:
 *       "200":
 *         description: Stripe Checkout Session created.
 *       "400":
 *         description: Invalid request.
 *       "500":
 *         description: Server error.
 */
app.post("/create-checkout-session", handleCheckout);

/**
 * @openapi
 * /:
 *   get:
 *     tags:
 *       - Pages
 *     summary: Home page.
 *     responses:
 *       "200":
 *         description: Home page.
 *
 * /login:
 *   get:
 *     tags:
 *       - Pages
 *     summary: Login page.
 *     responses:
 *       "200":
 *         description: Login page.
 *
 * /signup:
 *   get:
 *     tags:
 *       - Pages
 *     summary: Signup page.
 *     responses:
 *       "200":
 *         description: Signup page.
 *
 * /cart:
 *   get:
 *     tags:
 *       - Pages
 *     summary: Cart page.
 *     responses:
 *       "200":
 *         description: Cart page.
 */

app.get(["/", "/login", "/signup"], (req, res) => {
  res.sendFile(path.join(appRoot, "index.html"));
});

app.get("/cart", (req, res) => {
  res.sendFile(path.join(appRoot, "cart.html"));
});

app.listen(PORT, () => {
  console.log(`Stripe server running on http://localhost:${PORT}`);
});
