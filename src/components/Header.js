import React, { useState } from 'react';
import './Header.css';
import SearchIcon from '@material-ui/icons/Search';
import ShoppingBasketIcon from '@material-ui/icons/ShoppingBasket';
import { Link, useHistory } from 'react-router-dom';
import { useStateValue } from '../state/StateProvider';
import { auth } from '../services/firebase';
function Header() {
    const [{ basket, user, searchQuery }, dispatch] = useStateValue();
    const history = useHistory();
    const [signOutError, setSignOutError] = useState('');

    const searchProducts = (event) => {
        event.preventDefault();
        history.push('/');
    };

    const handleSignOut = async () => {
        try {
            await auth.signOut();
            history.replace('/');
        } catch (error) {
            setSignOutError(error.message || 'Unable to sign out.');
        }
    };

    return (
        <div className="header">
            <Link to="/">
                <img
                    className="header__logo"
                    src="https://pngimg.com/uploads/amazon/amazon_PNG11.png"
                    alt="Amazon clone home"
                />
            </Link>
            <form className="header__search" onSubmit={searchProducts} role="search">
                <input
                    className="header__searchInput"
                    type="search"
                    aria-label="Search products"
                    placeholder="Search products"
                    value={searchQuery || ''}
                    onChange={(event) => dispatch({
                        type: 'SET_SEARCH_QUERY',
                        query: event.target.value,
                    })}
                />
                <button className="header__searchButton" type="submit" aria-label="Search">
                    <SearchIcon className="header__searchIcon" />
                </button>
            </form>
            <div className="header__nav">
                {user ? (
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="header__option header__authButton"
                    >
                        <span className="header__optionLineOne">
                            Hello {user.email}
                        </span>
                        <span className="header__optionLineTwo">Sign out</span>
                    </button>
                ) : (
                    <Link to="/login" className="header__clearlink">
                        <div className="header__option">
                            <span className="header__optionLineOne">Hello Guest</span>
                            <span className="header__optionLineTwo">Sign in</span>
                        </div>
                    </Link>
                )}
                {user?.isAdmin && (
                    <Link to="/admin" className="header__clearlink">
                        <div className="header__option">
                            <span className="header__optionLineOne">Store</span>
                            <span className="header__optionLineTwo">Admin</span>
                        </div>
                    </Link>
                )}
                <Link to="/orders" className="header__clearlink">
                    <div className="header__option">
                        <span className="header__optionLineOne">Returns</span>
                        <span className="header__optionLineTwo">& Orders</span>
                    </div>
                </Link>
                <div className="header__option">
                    <span className="header__optionLineOne">Your</span>
                    <span className="header__optionLineTwo">Prime</span>
                </div>
                <Link to="/checkout" className="header__clearlink">
                    <div className="header__optionBasket">
                        <ShoppingBasketIcon />
                        <span className="header__optionLineTwo header__basketCount">
                            {basket.length}
                        </span>
                    </div>
                </Link>
            </div>
            {signOutError && <span className="header__error" role="alert">{signOutError}</span>}
        </div>
    );
}

export default Header;
