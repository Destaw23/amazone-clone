import React, { useState, useEffect } from 'react';
import { Link, useHistory } from 'react-router-dom';
import CheckoutProduct from '../components/CheckoutProduct';
import './Payment.css';
import { useStateValue } from '../state/StateProvider';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import CurrencyFormat from 'react-currency-format';
import axios from '../services/axios';
import { db } from '../services/firebase';

function Payment() {
    const [{ basket, user }, dispatch] = useStateValue();
    const history = useHistory();
    const stripe = useStripe();
    const elements = useElements();
    const [error, setError] = useState('');
    const [disabled, setDisabled] = useState(true);
    const [succeeded, setSucceeded] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [clientSecret, setClientSecret] = useState('');
    const [paymentAmount, setPaymentAmount] = useState(null);
    const [paymentItems, setPaymentItems] = useState([]);

    useEffect(() => {
        let isCurrent = true;
        setClientSecret('');
        setPaymentAmount(null);
        setPaymentItems([]);
        setError('');
        const getClientSecret = async () => {
            if (!basket.length || !user) {
                setClientSecret('');
                return;
            }

            try {
                const response = await axios.post('/payments/create', {
                    items: basket.map((item) => item.id),
                });
                if (isCurrent) {
                    setClientSecret(response.data.clientSecret);
                    setPaymentAmount(response.data.amount);
                    setPaymentItems(response.data.items);
                    setError('');
                }
            } catch (requestError) {
                if (isCurrent) {
                    setError(
                        requestError.response?.data?.error
                        || 'Unable to start checkout. Please try again.'
                    );
                }
            }
        };

        getClientSecret();
        return () => {
            isCurrent = false;
        };
    }, [basket, user]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!stripe || !elements || !clientSecret || !user) {
            setError('Sign in and wait for checkout to finish loading before paying.');
            return;
        }

        setProcessing(true);
        setError('');
        try {
            const result = await stripe.confirmCardPayment(clientSecret, {
                payment_method: {
                    card: elements.getElement(CardElement),
                },
            });
            if (result.error) {
                setError(result.error.message);
                return;
            }
            if (!result.paymentIntent || result.paymentIntent.status !== 'succeeded') {
                setError('The payment was not completed. Please try again.');
                return;
            }

            const paymentIntent = result.paymentIntent;
            await db.collection('users')
                .doc(user.uid)
                .collection('orders')
                .doc(paymentIntent.id)
                .set({
                    basket: paymentItems,
                    amount: paymentIntent.amount,
                    created: paymentIntent.created,
                });

            setSucceeded(true);
            dispatch({ type: 'EMPTY_BASKET' });
            history.replace('/orders');
        } catch (paymentError) {
            setError(paymentError.message || 'Payment failed. Please try again.');
        } finally {
            setProcessing(false);
        }
    };

    const handleChange = (event) => {
        setDisabled(event.empty);
        if (event.error) {
            setError(event.error.message);
        }
    };

    return (
        <div className="payment">
            <div className="payment__container">
                <h1>
                    Checkout (<Link to="/checkout">{basket.length} items</Link>)
                </h1>
                <div className="payment__section">
                    <div className="payment__title">
                        <h3>Delivery Address</h3>
                    </div>
                    <div className="payment__address">
                        <p>{user?.email || 'Sign in to complete your order'}</p>
                        <p>123 React Lane</p>
                        <p>Chicago, IL</p>
                    </div>
                </div>
                <div className="payment__section">
                    <div className="payment__title">
                        <h3>Review items and delivery</h3>
                    </div>
                    <div className="payment__items">
                        {(paymentItems.length ? paymentItems : basket).map((item, index) => (
                            <CheckoutProduct
                                key={`${item.id}-${index}`}
                                id={item.id}
                                title={item.title}
                                image={item.image}
                                price={item.price}
                                rating={item.rating}
                            />
                        ))}
                    </div>
                </div>
                <div className="payment__section">
                    <div className="payment__title">
                        <h3>Payment Method</h3>
                    </div>
                    <div className="payment__details">
                        {!user && (
                            <p>
                                Please <Link to="/login">sign in</Link> before paying.
                            </p>
                        )}
                        <form onSubmit={handleSubmit}>
                            <CardElement onChange={handleChange} />
                            <div className="payment__priceContainer">
                                <CurrencyFormat
                                    renderText={(value) => <h3>Order Total: {value}</h3>}
                                    decimalScale={2}
                                    value={
                                        paymentAmount === null
                                            ? 0
                                            : paymentAmount / 100
                                    }
                                    displayType="text"
                                    thousandSeparator
                                    prefix="$"
                                />
                                <button
                                    disabled={
                                        processing || disabled || succeeded || !clientSecret
                                        || !stripe || !user || !basket.length
                                    }
                                >
                                    <span>{processing ? 'Processing' : 'Buy Now'}</span>
                                </button>
                            </div>
                            {error && <div role="alert">{error}</div>}
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Payment;
