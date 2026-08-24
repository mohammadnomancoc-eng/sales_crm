# Sales CRM & Order Management System

## Project Overview

A full-stack CRM application for managing customers, products, and orders. Supports two roles: admin (full access) and sales agent (scoped to own data). Admins can manage products, update order statuses, and view reports. Sales agents can create orders and view their assigned customers and orders.

## Tech Stack

| Layer | Tools |
|-------|-------|
| Frontend | React 18, Vite, plain CSS, React Router v6, Axios |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB |
| Auth | JWT, bcrypt |

## Database Choice

MongoDB was chosen for the following reasons:

- CRM data has a flexible shape. Customers, orders, and products don't need rigid relational constraints. MongoDB's schema flexibility fits this well.
- Order items can be stored as separate documents and linked by reference, keeping the data normalized where it matters (e.g., purchase price locked at order time).
- Mongoose integrates cleanly with Express. The Node.js ecosystem has first-class MongoDB support.
- Aggregation pipelines handle reporting queries (top customers, agent performance, inactive customers) without needing a separate analytics layer.
- Development speed. No migrations, no table definitions. Define a schema in code and start writing.

## Setup Instructions

Prerequisites:
- Node.js v18+
- MongoDB running locally (or a remote URI)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set MONGO_URI, JWT_SECRET, PORT
node mockData.js    # seed the database
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Backend runs on `http://localhost:5000`. Frontend runs on `http://localhost:5173`.

## Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@crm.com | admin123 |
| Sales Agent | agent@crm.com | agent123 |

## API Endpoints

### Auth

| Method | Path | Auth | Role |
|--------|------|------|------|
| POST | /api/auth/signup | No | -- |
| POST | /api/auth/login | No | -- |
| GET | /api/auth/me | Yes | Both |

### Orders

| Method | Path | Auth | Role |
|--------|------|------|------|
| GET | /api/orders | Yes | Both (agent scoped) |
| GET | /api/orders/:id | Yes | Both (agent scoped) |
| POST | /api/orders | Yes | Both |
| PUT | /api/orders/:id/status | Yes | Admin only |

### Customers

| Method | Path | Auth | Role |
|--------|------|------|------|
| GET | /api/customers | Yes | Both (agent scoped) |

### Products

| Method | Path | Auth | Role |
|--------|------|------|------|
| GET | /api/products | Yes | Both |
| POST | /api/products | Yes | Admin only |
| PUT | /api/products/:id | Yes | Admin only |
| DELETE | /api/products/:id | Yes | Admin only |

### Reports

| Method | Path | Auth | Role |
|--------|------|------|------|
| GET | /api/reports/top-customers | Yes | Admin only |
| GET | /api/reports/inactive-customers | Yes | Admin only |
| GET | /api/reports/agent-performance | Yes | Admin only |

## Database Schema

**Users** -- name, email, passwordHash, role (admin or sales_agent), createdAt.

**Customers** -- name, email, phone, city, assignedAgent (ref to Users).

**Products** -- name, category, price, stock.

**Orders** -- customer (ref), createdBy (ref), status (PENDING/CONFIRMED/SHIPPED/DELIVERED/CANCELLED), totalAmount, createdAt.

**OrderItems** -- order (ref), product (ref), quantity, purchasePrice. The purchasePrice is captured from the product at order creation time and never updated afterward.

## Performance at Scale (1,000,000 orders)

How this system would handle a large dataset:

**Indexes on hot fields.** Add indexes on `status`, `createdBy`, `customer`, and `createdAt` in the Orders collection. These are the fields used in every list query, filter, and sort. Without indexes, MongoDB does full collection scans.

**Server-side pagination.** The API returns one page at a time (default 20 records). The frontend never loads the full dataset into memory. Pagination params (`page`, `limit`) translate directly to `$skip` and `$limit` in the aggregation pipeline.

**Database-level filtering and sorting.** All search, filter, and sort operations happen inside MongoDB, not in application code. The aggregation pipeline applies `$match` stages before `$lookup` where possible to reduce the working set early.

**Aggregation pipelines for reports.** Top customers, inactive customers, and agent performance are computed using `$group`, `$lookup`, and `$sort` inside MongoDB. No data is pulled to the app server for processing.

**Projection.** The orders list query uses `$project` to return only the fields the frontend needs (customer name/email/phone/city, agent name/email, order status/amount/date). Full documents are not transferred.

**Debounced search on the frontend.** Search input waits 400ms after the user stops typing before firing an API call. This avoids flooding the server with requests on every keystroke.

**The OFFSET pagination problem.** `$skip` gets slower as the offset grows. At page 50,000 with 20 records per page, MongoDB still scans and discards 999,980 documents. Cursor-based (keyset) pagination fixes this by filtering with a `$gt` or `$lt` on an indexed field (e.g., `createdAt` or `_id`) instead of skipping. The query always starts from a known position, so performance stays constant regardless of page depth. For a production system with millions of records, switching from offset to cursor pagination is necessary.

## Assumptions and Limitations

- Role is selected by the user during signup. In production, role assignment should be admin-controlled.
- No email verification. Any email can be used to register.
- No refresh token mechanism. The JWT expires in 7 days. After that, the user must log in again.
- Deleting a product does not check whether it is referenced by existing order items. Historical orders will have dangling product references.
