# Browser-only deployment guide

This method does not require installing Node.js, npm, Wrangler, Git, or GitHub Desktop.

You only need:

- A web browser
- A Cloudflare account
- A GitHub account
- The unzipped project files

Important: do not use Cloudflare Pages direct drag-and-drop upload for this project. This project uses the `functions/` folder for backend APIs, so it must be deployed by connecting a Git repository to Cloudflare Pages or by using Wrangler.

## 1. Create the D1 database in Cloudflare

1. Log in to Cloudflare.
2. Open Workers & Pages.
3. Open D1 SQL Database.
4. Click Create Database.
5. Name it `visitor-reception-db`.
6. Open the database and copy the Database ID.

## 2. Update `wrangler.toml`

Open `wrangler.toml` in the project folder.

Replace:

```toml
database_id = "REPLACE_WITH_YOUR_D1_DATABASE_ID"
```

with your real Database ID.

Keep this line unchanged:

```toml
binding = "DB"
```

Save the file.

## 3. Create the database tables

1. In Cloudflare, open your D1 database.
2. Open the Console or Query tab.
3. Open this project file on your computer:

```text
migrations/0001_schema.sql
```

4. Copy all of it.
5. Paste it into the D1 console.
6. Click Execute.

## 4. Add the six production screens and sample card numbers

Do this after the schema.

1. Open this project file:

```text
migrations/0003_initial_production_data.sql
```

2. Copy all of it.
3. Paste it into the D1 console.
4. Click Execute.

Do not run this file on production unless you intentionally want demo accounts:

```text
migrations/0002_seed_demo.sql
```

## 5. Upload the project to GitHub using the browser

1. Open GitHub.
2. Create a new repository named `visitor-reception-system`.
3. Open the unzipped `visitor-reception-system` folder on your computer.
4. Upload the CONTENTS of that folder to GitHub.

The repository root must directly show these items:

```text
public
functions
migrations
package.json
wrangler.toml
README.md
```

Do not upload the ZIP file itself.
Do not upload the parent folder so that files appear under `visitor-reception-system/public`.

## 6. Connect Cloudflare Pages to GitHub

1. In Cloudflare, open Workers & Pages.
2. Click Create Application.
3. Choose Pages.
4. Choose Connect to Git.
5. Select your GitHub account.
6. Select the `visitor-reception-system` repository.

Use these build settings:

```text
Framework preset: None
Build command: exit 0
Build output directory: public
Root directory: leave blank
Production branch: main
```

Deploy the site.

## 7. Add the setup secret

1. Open the Cloudflare Pages project.
2. Go to Settings.
3. Go to Variables and Secrets.
4. Add a new encrypted secret.
5. Name it:

```text
SETUP_KEY
```

6. Set a strong value, for example:

```text
ChangeThisToYourOwnStrongSetupKey2026!
```

7. Save.
8. Redeploy the project.

## 8. Create the first admin

Open:

```text
https://your-site.pages.dev/admin/setup
```

Enter your setup key.

Create your admin account.

Then log in at:

```text
https://your-site.pages.dev/admin/login
```

## 9. Create staff users

After logging in as admin:

1. Open Admin > Users.
2. Create a receptionist user.
3. Create a security user.

## 10. Test the visitor workflow

Open this on a guest screen:

```text
https://your-site.pages.dev/register?screen=R1S1
```

Submit a fake visitor.

Then log in as receptionist:

```text
https://your-site.pages.dev/reception/login
```

Approve the visitor and assign a card, for example `A001`.

Then log in as security:

```text
https://your-site.pages.dev/security/login
```

Confirm the visitor appears as currently inside.
