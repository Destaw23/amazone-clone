const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');
const { URL } = require('url');
const defaultProducts = require('./products.json');

admin.initializeApp();

const runtimeConfig = functions.config();
const stripeSecret = runtimeConfig.stripe && runtimeConfig.stripe.secret;
const stripe = stripeSecret ? require('stripe')(stripeSecret) : null;
const db = admin.firestore();
const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

const authenticate = async (request, response, next) => {
    const authorization = request.get('authorization') || '';
    if (!authorization.startsWith('Bearer ')) {
        return response.status(401).json({ error: 'Sign in is required.' });
    }

    try {
        request.user = await admin.auth().verifyIdToken(authorization.slice(7), true);
        return next();
    } catch (error) {
        return response.status(401).json({ error: 'Your session is invalid. Please sign in again.' });
    }
};

const requireAdmin = (request, response, next) => {
    if (request.user.admin !== true) {
        return response.status(403).json({ error: 'Administrator access is required.' });
    }
    return next();
};

const ensureProductsSeeded = async () => {
    const metadataReference = db.collection('_metadata').doc('products');
    const productReferences = defaultProducts.map((product) =>
        db.collection('products').doc(product.id)
    );

    await db.runTransaction(async (transaction) => {
        const metadata = await transaction.get(metadataReference);
        if (metadata.exists) {
            return;
        }

        const snapshots = await Promise.all(productReferences.map((reference) =>
            transaction.get(reference)
        ));
        snapshots.forEach((snapshot, index) => {
            if (!snapshot.exists) {
                const { id, ...data } = defaultProducts[index];
                transaction.create(snapshot.ref, data);
            }
        });
        transaction.create(metadataReference, {
            initializedAt: new Date().toISOString(),
        });
    });
};

const getProducts = async () => {
    await ensureProductsSeeded();
    const snapshot = await db.collection('products').get();
    return snapshot.docs
        .map((document) => ({ id: document.id, ...document.data() }))
        .sort((first, second) => first.title.localeCompare(second.title));
};

const validateProduct = (input) => {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const category = typeof input.category === 'string' ? input.category.trim() : '';
    const image = typeof input.image === 'string' ? input.image.trim() : '';
    const price = Number(input.price);
    const rating = Number(input.rating);

    if (title.length < 2 || title.length > 160) {
        return { error: 'Product title must be between 2 and 160 characters.' };
    }
    if (category.length < 2 || category.length > 50) {
        return { error: 'Category must be between 2 and 50 characters.' };
    }
    if (!Number.isFinite(price) || price <= 0 || price > 999999.99) {
        return { error: 'Price must be greater than zero and less than $1,000,000.' };
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return { error: 'Rating must be a whole number from 1 to 5.' };
    }
    if (image.length > 2048) {
        return { error: 'Image URL is too long.' };
    }

    try {
        const parsedImage = new URL(image);
        if (parsedImage.protocol !== 'https:' && parsedImage.protocol !== 'http:') {
            return { error: 'Image URL must use HTTP or HTTPS.' };
        }
    } catch (error) {
        return { error: 'Enter a valid product image URL.' };
    }

    return {
        product: {
            title,
            category,
            image,
            price: Math.round(price * 100) / 100,
            rating,
        },
    };
};

app.get('/', (request, response) => response.status(200).send('API is running'));

app.get('/products', async (request, response) => {
    try {
        return response.status(200).json(await getProducts());
    } catch (error) {
        console.error('Product catalog request failed:', error.message);
        return response.status(500).json({ error: 'Unable to load products.' });
    }
});

app.get('/admin/users', authenticate, requireAdmin, async (request, response) => {
    try {
        const pageToken = request.query.pageToken || undefined;
        const result = await admin.auth().listUsers(1000, pageToken);
        return response.status(200).json({
            users: result.users.map((user) => ({
                uid: user.uid,
                email: user.email || '',
                disabled: user.disabled,
                emailVerified: user.emailVerified,
                createdAt: user.metadata.creationTime,
                lastSignInTime: user.metadata.lastSignInTime || null,
            })),
            nextPageToken: result.pageToken || null,
        });
    } catch (error) {
        console.error('Admin user list request failed:', error.message);
        return response.status(500).json({ error: 'Unable to load users.' });
    }
});

app.patch('/admin/users/:uid', authenticate, requireAdmin, async (request, response) => {
    const { disabled } = request.body || {};
    if (typeof disabled !== 'boolean') {
        return response.status(400).json({ error: 'Provide a boolean disabled value.' });
    }
    if (disabled && request.params.uid === request.user.uid) {
        return response.status(400).json({ error: 'You cannot disable your own account.' });
    }

    try {
        const user = await admin.auth().updateUser(request.params.uid, { disabled });
        return response.status(200).json({
            uid: user.uid,
            email: user.email || '',
            disabled: user.disabled,
        });
    } catch (error) {
        const status = error.code === 'auth/user-not-found' ? 404 : 500;
        console.error('Admin user update failed:', error.message);
        return response.status(status).json({
            error: status === 404 ? 'User not found.' : 'Unable to update user.',
        });
    }
});

app.post('/admin/products', authenticate, requireAdmin, async (request, response) => {
    const validation = validateProduct(request.body || {});
    if (validation.error) {
        return response.status(400).json({ error: validation.error });
    }

    try {
        const reference = await db.collection('products').add(validation.product);
        return response.status(201).json({ id: reference.id, ...validation.product });
    } catch (error) {
        console.error('Admin product create failed:', error.message);
        return response.status(500).json({ error: 'Unable to create product.' });
    }
});

app.patch('/admin/products/:id', authenticate, requireAdmin, async (request, response) => {
    const validation = validateProduct(request.body || {});
    if (validation.error) {
        return response.status(400).json({ error: validation.error });
    }

    try {
        const reference = db.collection('products').doc(request.params.id);
        const existing = await reference.get();
        if (!existing.exists) {
            return response.status(404).json({ error: 'Product not found.' });
        }
        await reference.set(validation.product);
        return response.status(200).json({ id: reference.id, ...validation.product });
    } catch (error) {
        console.error('Admin product update failed:', error.message);
        return response.status(500).json({ error: 'Unable to update product.' });
    }
});

app.delete('/admin/products/:id', authenticate, requireAdmin, async (request, response) => {
    try {
        const reference = db.collection('products').doc(request.params.id);
        const existing = await reference.get();
        if (!existing.exists) {
            return response.status(404).json({ error: 'Product not found.' });
        }
        await reference.delete();
        return response.status(204).send();
    } catch (error) {
        console.error('Admin product delete failed:', error.message);
        return response.status(500).json({ error: 'Unable to delete product.' });
    }
});

app.post('/payments/create', authenticate, async (request, response) => {
    const { items } = request.body || {};
    if (
        !Array.isArray(items)
        || items.length === 0
        || items.length > 100
        || items.some((id) => typeof id !== 'string' || !id)
    ) {
        return response.status(400).json({ error: 'Provide between 1 and 100 valid products.' });
    }
    if (!stripe) {
        return response.status(503).json({ error: 'Payments are not configured on this server.' });
    }

    try {
        await ensureProductsSeeded();
        const productSnapshots = await Promise.all(items.map((id) =>
            db.collection('products').doc(id).get()
        ));
        let amount = 0;
        const orderItems = [];
        for (const productSnapshot of productSnapshots) {
            if (!productSnapshot.exists) {
                return response.status(400).json({ error: 'Your basket contains an unknown product.' });
            }
            const product = productSnapshot.data();
            const price = product.price;
            if (!Number.isFinite(price) || price <= 0) {
                return response.status(400).json({ error: 'A basket product has an invalid price.' });
            }
            amount += Math.round(price * 100);
            orderItems.push({ id: productSnapshot.id, ...product });
        }

        if (!Number.isSafeInteger(amount) || amount < 50 || amount > 99999999) {
            return response.status(400).json({ error: 'The order total is outside the allowed range.' });
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount,
            currency: 'usd',
            metadata: { userId: request.user.uid },
        });
        return response.status(201).json({
            clientSecret: paymentIntent.client_secret,
            amount: paymentIntent.amount,
            items: orderItems,
        });
    } catch (error) {
        console.error('Payment intent creation failed:', error.message);
        return response.status(502).json({ error: 'Unable to start payment. Please try again.' });
    }
});

exports.api = functions.https.onRequest(app);
