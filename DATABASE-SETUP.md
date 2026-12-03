# Database Setup Guide

## Current Status
⚠️ **Database connection is not configured**

The application is ready to run, but needs a PostgreSQL database connection.

## Quick Setup Options

### Option 1: Supabase (Recommended - Fastest)

**Why**: Free tier, no installation, works immediately

1. Go to https://supabase.com and create account
2. Click "New Project"
3. Choose organization and set:
   - Project name: `returndesk`
   - Database password: (choose strong password)
   - Region: (closest to you)
4. Wait 2-3 minutes for project to initialize
5. Go to **Settings** → **Database**
6. Scroll to **Connection Pooling** section
7. Copy the **URI** (looks like: `postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-us-west-1.pooler.supabase.com:6543/postgres`)
8. Update your `.env` file:
   ```env
   DATABASE_URL="[paste the URI here]"
   ```
9. Run migrations:
   ```bash
   npm run db:migrate
   ```

**Done!** Your database is ready.

---

### Option 2: Railway

**Why**: Simple, free tier, good for development

1. Go to https://railway.app and create account
2. Click "New Project" → "Provision PostgreSQL"
3. Click on the PostgreSQL service
4. Go to **Variables** tab
5. Copy the **DATABASE_URL** value
6. Update your `.env` file:
   ```env
   DATABASE_URL="[paste here]"
   ```
7. Run migrations:
   ```bash
   npm run db:migrate
   ```

**Done!** Your database is ready.

---

### Option 3: Neon (Serverless)

**Why**: Serverless PostgreSQL, generous free tier

1. Go to https://neon.tech and create account
2. Create a new project (name: `returndesk`)
3. Copy the connection string shown
4. Update your `.env` file:
   ```env
   DATABASE_URL="[paste here]"
   ```
5. Run migrations:
   ```bash
   npm run db:migrate
   ```

**Done!** Your database is ready.

---

### Option 4: Local PostgreSQL

**Why**: Full control, works offline

#### If PostgreSQL is Already Installed

1. Find your PostgreSQL credentials (username/password)
2. Update `.env`:
   ```env
   DATABASE_URL="postgresql://your_username:your_password@localhost:5432/returndesk"
   ```
3. Run migrations:
   ```bash
   npm run db:migrate
   ```

#### If PostgreSQL is NOT Installed

**Windows**:
1. Download from https://www.postgresql.org/download/windows/
2. Run installer (choose all default options)
3. During installation, set password for `postgres` user (remember this!)
4. After installation completes, update `.env`:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/returndesk"
   ```
5. Run migrations:
   ```bash
   npm run db:migrate
   ```

**Mac** (with Homebrew):
```bash
brew install postgresql@14
brew services start postgresql@14
createuser -s postgres
createdb returndesk
```
Then update `.env`:
```env
DATABASE_URL="postgresql://postgres@localhost:5432/returndesk"
```

**Linux** (Ubuntu/Debian):
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo -u postgres createdb returndesk
```
Then update `.env` with your credentials.

---

## After Database is Connected

### 1. Run Migrations
```bash
npm run db:migrate
```

This will:
- Create the `returndesk` database (if needed)
- Create `return_requests` table
- Create `notes` table
- Set up all enums
- Create indexes

### 2. Verify Connection
```bash
npx prisma studio
```

This opens a visual database browser. You should see empty `ReturnRequest` and `Note` tables.

### 3. Seed Sample Data (Optional)
```bash
npm run db:seed
```

This creates 30+ sample return requests for testing.

### 4. Start Development
```bash
npm run dev
```

Open http://localhost:3000

---

## Troubleshooting

### "Authentication failed"
- Double-check credentials in `.env`
- Ensure no extra spaces or quotes
- For Supabase/Railway/Neon: copy connection string exactly as shown

### "Connection refused"
- For cloud services: check internet connection
- For local PostgreSQL: ensure PostgreSQL is running
  ```bash
  # Windows (in Services)
  # Look for "postgresql-x64-14" service
  
  # Mac
  brew services list
  
  # Linux
  sudo systemctl status postgresql
  ```

### "Database does not exist"
- The migration will create it automatically
- If manual creation needed:
  ```bash
  createdb returndesk
  ```

### "Port 5432 already in use"
- Another PostgreSQL instance is running
- Either use that instance or change the port in `.env`

---

## Connection String Format

```
postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE
```

**Example (Local)**:
```
postgresql://postgres:mypassword@localhost:5432/returndesk
```

**Example (Supabase)**:
```
postgresql://postgres.[ref]:[password]@aws-0-us-west-1.pooler.supabase.com:6543/postgres
```

**Example (Railway)**:
```
postgresql://postgres:password@containers-us-west-1.railway.app:5432/railway
```

---

## Next Steps After Setup

Once database is connected and migrated:

1. ✅ Database foundation complete
2. 🚀 Continue to Phase 2: Core Backend Implementation
3. 🚀 Continue to Phase 3: Frontend Implementation
4. 🚀 Continue to Phase 4: Testing & Verification

---

**Need Help?** 

Check the main README.md for more details or refer to the comprehensive documentation in the `docs/` directory.
