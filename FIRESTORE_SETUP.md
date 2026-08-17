# Firebase Firestore Setup Instructions

## IMPORTANT: Configure Firestore Security Rules

Your expenses are not showing because **Firestore security rules need to be configured**.

### Step 1: Go to Firebase Console
1. Open: https://console.firebase.google.com/
2. Select your project: **currency-f083a**

### Step 2: Configure Firestore Rules
1. Click **Firestore Database** in left menu
2. Click **Rules** tab at the top
3. Replace the existing rules with:

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Allow users to read/write their own expenses
    match /expenses/{expenseId} {
      allow read, write: if request.auth != null && 
                          request.auth.token.email == resource.data.userEmail;
      allow create: if request.auth != null && 
                       request.auth.token.email == request.resource.data.userEmail;
    }
    
    // Allow users to read/write their own budgets (assigned amounts)
    match /budgets/{budgetId} {
      allow read, write: if request.auth != null && 
                          request.auth.token.email == resource.data.userEmail;
      allow create: if request.auth != null && 
                       request.auth.token.email == request.resource.data.userEmail;
    }
  }
}
```

4. Click **Publish** button

### Step 3: Create Firestore Database (if not created)
If you see "Create database" button:
1. Click **Create database**
2. Select **Start in production mode**
3. Choose location: **nam5 (us-central)**
4. Click **Enable**
5. Then follow Step 2 above to set rules

### What These Rules Do:
- ✅ Users can only read/write their own expenses (matched by email)
- ✅ Authenticated users required
- ✅ Data is secure and private per user

### After Setting Rules:
1. Restart your Expo app (press `Ctrl+C` in terminal, then `npx expo start`)
2. Login to your app
3. Add an expense
4. It should now save to Firestore cloud!

### Verify It's Working:
1. In Firebase Console → Firestore Database → Data tab
2. You should see "expenses" collection with your data
3. Check the browser console for logs with ✅ and 📾 emojis
