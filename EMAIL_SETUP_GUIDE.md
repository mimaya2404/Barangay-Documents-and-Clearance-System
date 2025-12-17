# Email Setup Guide - Casinglot Barangay

## How Email Works in This System

**YOU ONLY NEED ONE GMAIL ACCOUNT** (the barangay office email)!

- ✅ **One Gmail account** (e.g., `barangay.casinglot@gmail.com`) - This is YOUR office email
- ✅ The system automatically sends emails **TO** each resident's email address
- ❌ You do **NOT** need to set up each resident's Gmail account
- ❌ Residents don't need to do anything - they just need their email in their account

### How It Works:
1. Staff marks request as "Done" or "Declined"
2. System automatically finds the resident's email address from the database
3. System sends email FROM: `barangay.casinglot@gmail.com` TO: `resident@gmail.com`
4. Resident receives email in their inbox automatically

---

## Step-by-Step Setup

### Step 1: Create/Use ONE Gmail Account for Barangay Office

Create a Gmail account like:
- `barangay.casinglot@gmail.com`
- `casinglot.barangay.office@gmail.com`
- Or use an existing barangay email

### Step 2: Enable Gmail App Password

1. Go to your Google Account: https://myaccount.google.com/
2. Go to **Security** → **2-Step Verification** (enable it if not enabled)
3. Go to **Security** → **App passwords**
4. Select "Mail" and "Other (Custom name)"
5. Type "Barangay Portal" and click Generate
6. Copy the 16-character password (looks like: `abcd efgh ijkl mnop`)

### Step 3: Configure .env File

Open `backend/.env` file and add/update these settings:

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=barangay.casinglot@gmail.com
MAIL_PASSWORD=your-16-character-app-password-here
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=barangay.casinglot@gmail.com
MAIL_FROM_NAME="Casinglot Barangay"
```

**Important Notes:**
- Replace `barangay.casinglot@gmail.com` with YOUR actual Gmail
- Replace `your-16-character-app-password-here` with the App Password from Step 2
- Remove spaces from the app password (e.g., `abcdefghijklmnop`)

### Step 4: Restart Laravel Server

After updating `.env`, restart your Laravel server:
- Stop the server (Ctrl+C)
- Start it again: `php artisan serve`

---

## Testing

### Option 1: Test with Real Emails
1. Make sure a resident account has a valid email address
2. Mark a request as "Done" or "Declined"
3. Check the resident's email inbox

### Option 2: Test with Log (For Development)

If you want to test without setting up Gmail, use log driver:

```env
MAIL_MAILER=log
```

This will save emails to `backend/storage/logs/laravel.log` instead of sending them.

---

## Troubleshooting

### Check Logs
Look at `backend/storage/logs/laravel.log` for email-related entries:
- "Attempting to send email notification" = System is trying to send
- "Email sent successfully" = Email was sent! ✅
- "Failed to send email notification" = Error occurred (check error message)

### Common Issues

1. **"This password does not use the Bcrypt algorithm"**
   - You're using your regular Gmail password instead of App Password
   - Solution: Generate and use an App Password (Step 2)

2. **"Connection timeout" or "Could not connect"**
   - Check your internet connection
   - Verify Gmail settings are correct in .env

3. **"Email not sent - resident or email not found"**
   - The resident account doesn't have an email address
   - Solution: Make sure resident's account has a valid email

---

## Example Flow

1. **Resident Registration:**
   - Resident registers with email: `juan.dela.cruz@gmail.com`
   - This email is saved in database

2. **Staff Action:**
   - Staff marks request as "Done"
   - System looks up: resident email = `juan.dela.cruz@gmail.com`

3. **Email Sent:**
   - FROM: `barangay.casinglot@gmail.com` (Casinglot Barangay)
   - TO: `juan.dela.cruz@gmail.com`
   - Subject: "Your Certificate of Indigency Request is Ready for Claiming"
   - Content: Email template with all details

4. **Resident Receives:**
   - Email appears in `juan.dela.cruz@gmail.com` inbox
   - Resident sees it was from "Casinglot Barangay"

---

## Summary

✅ **ONE Gmail account** = Barangay office email  
✅ **System sends automatically** to resident emails  
✅ **Residents receive** emails in their inbox  
❌ **NO need** to set up each resident's Gmail  
❌ **NO need** for residents to configure anything

