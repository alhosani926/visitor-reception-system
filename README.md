# Visitor Reception & Access Management System

A professional Cloudflare Pages + Cloudflare D1 visitor reception system for guest self-registration, receptionist approval, security visibility, admin management, and future one-day QR access.

## What is included

- Public guest registration at `/register`
- Admin login and dashboard at `/admin/login` and `/admin/dashboard`
- Reception login and dashboard at `/reception/login` and `/reception/dashboard`
- Security login and dashboard at `/security/login` and `/security/dashboard`
- First-admin setup at `/admin/setup`
- English and Arabic language switch with LTR / RTL layout
- Company logo in header, login, registration, dashboards, and printable visitor pass
- Cloudflare Pages Functions backend APIs
- Cloudflare D1 database schema using binding name `DB`
- Password hashing with PBKDF2-SHA256
- HttpOnly session cookies
- Role-based page and API protection
- Visitor auto-fill from D1 by phone number
- Access card duplicate-use prevention
- CSV report export
- Future QR-code database table and `/qr/verify` placeholder

## Project structure

```text
public/                  Static website files served by Cloudflare Pages
functions/               Cloudflare Pages Functions backend and middleware
migrations/              D1 schema and optional demo seed
wrangler.toml            Cloudflare Pages / D1 configuration
package.json             Wrangler scripts
DEPLOYMENT.md            Deployment guide
TESTING.md               Test plan
SECURITY.md              Security notes
```

## Important deployment note

This project uses a `functions/` folder for backend APIs. Deploy it with Wrangler from the project root. Cloudflare dashboard drag-and-drop upload is useful for static-only Pages sites, but this project needs Wrangler so the Pages Functions folder is uploaded.

## Default D1 binding

The backend expects the D1 binding to be named:

```text
DB
```

Do not rename it unless you also update the code.

## Demo seed accounts

The optional `0002_seed_demo.sql` file creates demo accounts for local or staging tests only:

```text
admin / Admin12345!
reception / Reception123!
security / Security123!
```

Do not use the demo seed in production. In production, use `/admin/setup` to create your real first admin.
