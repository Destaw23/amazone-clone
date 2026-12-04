import './styles/App.css';
import Header from './components/Header';
import Home from './pages/Home';
import { BrowserRouter as Router, Switch, Route } from 'react-router-dom';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import { useStateValue } from './state/StateProvider';
import React, { useEffect } from 'react';
import { auth } from './services/firebase';
import Payment from './pages/Payment';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import Orders from './pages/Orders';
import Footer from './components/Footer';
import Admin from './pages/Admin';
const stripePromise = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY)
  : null;


function App() {
  const [, dispatch] = useStateValue();
  useEffect(() => {
    return auth.onAuthStateChanged(async (authUser) => {
      if (!authUser) {
        dispatch({ type: 'SET_USER', user: null });
        return;
      }

      try {
        const token = await authUser.getIdTokenResult();
        if (!auth.currentUser || auth.currentUser.uid !== authUser.uid) {
          return;
        }
        dispatch({
          type: 'SET_USER',
          user: {
            uid: authUser.uid,
            email: authUser.email,
            isAdmin: token.claims.admin === true,
          },
        });
      } catch (error) {
        if (!auth.currentUser || auth.currentUser.uid !== authUser.uid) {
          return;
        }
        console.error('Unable to verify the signed-in user:', error);
        dispatch({
          type: 'SET_USER',
          user: null,
          error: 'Could not verify your session. Please sign in again.',
        });
      }
    });
  }, [dispatch]);

  return (
    <Router>
      <div className="App">
        <Switch>
          <Route path="/orders">
            <Header />
            <Orders />
          </Route>
          <Route path="/admin">
            <Header />
            <Admin />
          </Route>
          <Route path="/login">
            <Login />
          </Route>
          <Route path="/payment">
            <Header />
            <Elements stripe={stripePromise}>
              <Payment />
            </Elements>
          </Route>
          <Route path="/checkout">
            <Header />
            <Checkout />
          </Route>
          <Route path="/">
            <Header />
            <Home />
            <Footer />
          </Route>
        </Switch>
      </div>
    </Router>
  );
}

export default App;
