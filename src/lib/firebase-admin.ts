
'use server';

import { initializeApp, getApps, getApp, type App } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import {getProjectNumber} from "firebase-admin/project-management";

// Ensure that this file is only ever imported on the server.

const getAdminApp = (): App => {
    if (getApps().length > 0) {
        return getApp();
    }

    // Otherwise, initialize a new app
    const app = initializeApp();
    
    getProjectNumber(app)
        .then((projectNumber) => {
            console.log(`Firebase Admin SDK initialized for project number: ${projectNumber}`);
        })
        .catch((error) => {
            console.error('Error getting project number:', error);
        });

    return app;
}

const adminApp = getAdminApp();
const adminDb = getFirestore(adminApp);
const adminAuth = getAuth(adminApp);

export { adminDb, adminAuth, adminApp };
