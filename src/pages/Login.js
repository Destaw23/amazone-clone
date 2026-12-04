import React, { useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { auth } from '../services/firebase';
import './Login.css';

function Login() {
    const history = useHistory();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isRegistering, setIsRegistering] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const submit = async (event) => {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            const credential = isRegistering
                ? await auth.createUserWithEmailAndPassword(email.trim(), password)
                : await auth.signInWithEmailAndPassword(email.trim(), password);
            const token = await credential.user.getIdTokenResult(true);
            history.replace(token.claims.admin === true ? '/admin' : '/');
        } catch (authError) {
            setError(authError.message || 'Unable to authenticate. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const toggleMode = () => {
        setError('');
        setIsRegistering((registering) => !registering);
    };

    return (
        <div className="login">
            <Link to="/">
                <img
                    className="login__logo"
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/1024px-Amazon_logo.svg.png"
                    alt="Amazon clone home"
                />
            </Link>
            <div className="login__container">
                <h1>{isRegistering ? 'Create account' : 'Sign in'}</h1>

                <form onSubmit={submit}>
                    <label htmlFor="login-email">Email</label>
                    <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />

                    <label htmlFor="login-password">Password</label>
                    <input
                        id="login-password"
                        type="password"
                        autoComplete={isRegistering ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        minLength="6"
                        required
                    />

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="login__signInButton"
                    >
                        {isSubmitting
                            ? 'Please wait...'
                            : (isRegistering ? 'Create account' : 'Sign in')}
                    </button>
                </form>

                {error && <p className="login__error" role="alert">{error}</p>}

                <p className="login__terms">
                    By continuing, you agree to the store terms and privacy notice.
                </p>

                <button
                    type="button"
                    onClick={toggleMode}
                    className="login__registerButton"
                >
                    {isRegistering
                        ? 'Already have an account? Sign in'
                        : 'New customer? Create your account'}
                </button>
            </div>
        </div>
    );
}

export default Login;
