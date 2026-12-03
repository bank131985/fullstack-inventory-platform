# API contract

Base URL: `http://localhost:4000/api`. Swagger: `/docs` on port 4000. Authenticated routes use `Authorization: Bearer <token>`.

| Method | Route | Access |
|---|---|---|
| GET | /health | Public |
| POST | /auth/login | Public (email/password) |
| GET | /inventory/dashboard | Admin/viewer |
| GET | /inventory/products?search=&page=1 | Admin/viewer |
| POST | /inventory/products | Admin |
| GET | /inventory/products/:id/movements?page=1 | Admin/viewer |
| POST | /inventory/products/:id/movements | Admin |

Product create: `{"sku":"A-01","name":"Demo product","reorderLevel":5}`. Initial stock is 0. Movement: `{"requestId":"d841520f-3d1b-4cfe-9e19-eed75d2d2d39","direction":"IN","quantity":10,"reason":"Initial receipt"}`. Use a new UUID per operation; retry with identical UUID and payload. Success returns `{movement,replayed}` (201 including replay in this demo). 400 invalid input, 401 invalid credentials, 403 denied role, 404 unknown product on movement, 409 insufficient stock or conflicting key/SKU. List returns `{items,total,page}`, 25 records per page.
