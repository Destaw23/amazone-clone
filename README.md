# Amazon Clone

A React storefront backed by Firebase Authentication, Firestore, Firebase Cloud Functions, and Stripe test-mode payments.

## Project layout

```text
src/
  components/   Shared storefront and checkout UI
  pages/        Home, checkout, admin, login, and order screens
  services/     Firebase and API clients
  state/        Shared React state and reducer
  styles/       App-wide styles
functions/
  index.js      Catalog, payment, and administrator API
  products.json Initial Firestore product catalog
  scripts/      Trusted Firebase administration scripts
```

## Firebase project setup

The app is configured for Firebase project `clone-cee90`. Its web app is registered as `amazon-clone-web`, Email/Password Authentication is enabled, and the default Firestore database has been created in `us-central1`.

The project is linked in `.firebaserc`. Run `firebase login` and `firebase use` to verify the selected project before deployment.

## Local setup

1. Install frontend dependencies with `npm install`.
2. Install Cloud Functions dependencies with `npm install --prefix functions`.
3. Copy `.env.example` to `.env`. Add a Stripe publishable test key only if you want to test payments.
4. Start the frontend with `npm start`.

The Firebase web configuration is in `src/services/firebase.js`. The first product-catalog request initializes Firestore from `functions/products.json` if the collection is empty. Products are then loaded from Firestore; updates made in the admin panel are immediately reflected in the storefront.

## Admin access and management

Admins and shoppers use the same sign-in screen. New accounts can be created there; administrators are redirected to `/admin` after signing in. The dashboard can list users, disable/re-enable accounts, and create, edit, or delete products. Admin API endpoints verify Firebase ID tokens and require the `admin: true` custom claim. Admin rights cannot be granted from the browser.

To grant or revoke administrator access, run the script from a trusted machine authenticated with Google Application Default Credentials that have Firebase Authentication administration permission:

```sh
gcloud auth application-default login
npm --prefix functions run set-admin -- FIREBASE_AUTH_UID grant
npm --prefix functions run set-admin -- FIREBASE_AUTH_UID revoke
```

After changing a user's claim, have them sign out and sign back in to refresh their token. Do not expose service-account credentials or commit them to the repository.

## Payments and backend

The Firebase project is currently on the Spark plan. Deploying Cloud Functions requires upgrading to Blaze, which may incur charges. The admin API and payment API will not be available in the cloud until Functions are deployed.

Set the Stripe **test** secret key in Firebase Functions config before deploying or running the Functions emulator:

```sh
firebase functions:config:set stripe.secret="sk_test_your_key"
```

For local development, create `functions/.runtimeconfig.json` from `firebase functions:config:get`. Do not commit Stripe secrets or runtime config.

The payment API requires a valid Firebase ID token and calculates the charge using current Firestore product prices, not a total supplied by the browser. Firestore rules allow public product reads, deny direct product writes, and restrict order records to their owner; product changes go through the admin API.

## Build and deploy

```sh
npm run build
firebase deploy --only functions,hosting,firestore:rules
```

Payments require Firebase Authentication, Firestore, and Stripe to be configured in their respective projects.
