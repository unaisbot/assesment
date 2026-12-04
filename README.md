# TBARC Assessment Portal

A GitHub Pages + Firebase starter for quick, admin-approved TBARC session assessments.

## Included in this starter

- Participant registration using a name only
- Firebase Anonymous Authentication for participants
- Live approval status updates
- Admin email/password sign-in
- Admin approval and rejection of registrations
- Firebase Firestore for participant records

The assessment question interface, publishing controls, scoring and result history will be added in later stages.

## 1. Configure Firebase

Open `firebase.js` and replace every placeholder with the Web App configuration from:

Firebase Console → Project settings → General → Your apps → SDK setup and configuration.

Do not put service-account private keys in this repository.

## 2. Firebase services

Confirm these are enabled:

- Authentication → Anonymous
- Authentication → Email/Password (admin account only)
- Cloud Firestore

Create the administrator user in Authentication, then create this Firestore document:

- Collection: `admins`
- Document ID: the administrator's Firebase Authentication UID
- Fields:
  - `role` (string): `admin`
  - `active` (boolean): `true`

The Firestore rules must match the rules configured in your Firebase project.

## 3. Upload to GitHub

Upload the files in this folder to the root of your `assessment` repository. Keep the filenames and folder structure unchanged.

## 4. Enable GitHub Pages

In the GitHub repository:

Settings → Pages → Build and deployment → Deploy from a branch.

Choose branch `main`, folder `/ (root)`, then Save.

Participant page: `https://YOUR-GITHUB-USERNAME.github.io/assessment/`

Admin page: `https://YOUR-GITHUB-USERNAME.github.io/assessment/admin.html`

## Important security notes

This starter is intended for low-stakes, quick session assessments. Anonymous registration with a name alone does not verify a participant's real-world identity. Anyone with access to the public site can create a pending registration.

The browser-based assessment starter is not a secure proctoring system. Do not use it for high-stakes examinations. Client-side scoring can be manipulated; later stages must clearly account for this limitation.

Keep Firestore rules restrictive. Never allow participants to write admin records, change their own approval status, read answer keys, or edit submitted results.
