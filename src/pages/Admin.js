import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../services/axios';
import { useStateValue } from '../state/StateProvider';
import './Admin.css';

const emptyProduct = {
    title: '',
    category: '',
    price: '',
    rating: '5',
    image: '',
};

const getErrorMessage = (error) =>
    error.response?.data?.error || error.message || 'The request could not be completed.';

function Admin() {
    const [{ user, authReady, authError }] = useStateValue();
    const [users, setUsers] = useState([]);
    const [products, setProducts] = useState([]);
    const [nextPageToken, setNextPageToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const [savingProduct, setSavingProduct] = useState(false);
    const [updatingUser, setUpdatingUser] = useState('');
    const [editingProductId, setEditingProductId] = useState('');
    const [productForm, setProductForm] = useState(emptyProduct);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        if (!user?.isAdmin) {
            setLoading(false);
            return undefined;
        }

        let isCurrent = true;
        Promise.all([
            axios.get('/admin/users'),
            axios.get('/products'),
        ])
            .then(([usersResponse, productsResponse]) => {
                if (isCurrent) {
                    setUsers(usersResponse.data.users);
                    setNextPageToken(usersResponse.data.nextPageToken);
                    setProducts(productsResponse.data);
                    setError('');
                }
            })
            .catch((requestError) => {
                if (isCurrent) {
                    setError(getErrorMessage(requestError));
                }
            })
            .finally(() => {
                if (isCurrent) {
                    setLoading(false);
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [user?.isAdmin]);

    const loadNextUsers = async () => {
        if (!nextPageToken) {
            return;
        }
        try {
            const response = await axios.get('/admin/users', {
                params: { pageToken: nextPageToken },
            });
            setUsers((currentUsers) => [...currentUsers, ...response.data.users]);
            setNextPageToken(response.data.nextPageToken);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    };

    const updateUserStatus = async (targetUser) => {
        setError('');
        setNotice('');
        setUpdatingUser(targetUser.uid);
        try {
            const response = await axios.patch(`/admin/users/${targetUser.uid}`, {
                disabled: !targetUser.disabled,
            });
            setUsers((currentUsers) => currentUsers.map((item) =>
                item.uid === response.data.uid
                    ? { ...item, disabled: response.data.disabled }
                    : item
            ));
            setNotice(`${response.data.email || 'User'} account ${response.data.disabled ? 'disabled' : 'enabled'}.`);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setUpdatingUser('');
        }
    };

    const handleProductSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setNotice('');
        setSavingProduct(true);

        const product = {
            ...productForm,
            price: Number(productForm.price),
            rating: Number(productForm.rating),
        };
        try {
            if (editingProductId) {
                const response = await axios.patch(`/admin/products/${editingProductId}`, product);
                setProducts((currentProducts) => currentProducts.map((item) =>
                    item.id === editingProductId ? response.data : item
                ));
                setNotice('Product updated.');
            } else {
                const response = await axios.post('/admin/products', product);
                setProducts((currentProducts) => [...currentProducts, response.data]);
                setNotice('Product created.');
            }
            setProductForm(emptyProduct);
            setEditingProductId('');
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setSavingProduct(false);
        }
    };

    const editProduct = (product) => {
        setEditingProductId(product.id);
        setProductForm({
            title: product.title,
            category: product.category,
            price: String(product.price),
            rating: String(product.rating),
            image: product.image,
        });
        setError('');
        setNotice('');
    };

    const deleteProduct = async (product) => {
        if (!window.confirm(`Delete "${product.title}"?`)) {
            return;
        }
        setError('');
        setNotice('');
        try {
            await axios.delete(`/admin/products/${product.id}`);
            setProducts((currentProducts) =>
                currentProducts.filter((item) => item.id !== product.id)
            );
            if (editingProductId === product.id) {
                setEditingProductId('');
                setProductForm(emptyProduct);
            }
            setNotice('Product deleted.');
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    };

    const cancelEdit = () => {
        setEditingProductId('');
        setProductForm(emptyProduct);
        setError('');
        setNotice('');
    };

    if (!authReady) {
        return <main className="admin"><p role="status">Checking your account...</p></main>;
    }

    if (authError) {
        return <main className="admin"><p className="admin__error" role="alert">{authError}</p></main>;
    }

    if (!user) {
        return (
            <main className="admin admin__access">
                <h1>Sign in required</h1>
                <p>Sign in with an administrator account to open the dashboard.</p>
                <Link to="/login">Go to sign in</Link>
            </main>
        );
    }

    if (!user.isAdmin) {
        return (
            <main className="admin admin__access">
                <h1>Administrator access required</h1>
                <p>Your account does not have permission to manage this store.</p>
                <Link to="/">Return to the store</Link>
            </main>
        );
    }

    return (
        <main className="admin">
            <header className="admin__heading">
                <div>
                    <h1>Store administration</h1>
                    <p>Signed in as {user.email}</p>
                </div>
            </header>

            {error && <p className="admin__error" role="alert">{error}</p>}
            {notice && <p className="admin__notice" role="status">{notice}</p>}

            {loading ? (
                <p role="status">Loading administration data...</p>
            ) : (
                <>
                    <section className="admin__section">
                        <h2>Users</h2>
                        <p>Disable or re-enable accounts. You cannot disable your own account.</p>
                        <div className="admin__tableWrap">
                            <table className="admin__table">
                                <thead>
                                    <tr>
                                        <th>Email</th>
                                        <th>Created</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((item) => (
                                        <tr key={item.uid}>
                                            <td>{item.email || 'No email'}</td>
                                            <td>{item.createdAt || 'Unknown'}</td>
                                            <td>{item.disabled ? 'Disabled' : 'Active'}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        updatingUser === item.uid
                                                        || item.uid === user.uid
                                                    }
                                                    onClick={() => updateUserStatus(item)}
                                                >
                                                    {updatingUser === item.uid
                                                        ? 'Saving...'
                                                        : (item.disabled ? 'Enable' : 'Disable')}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {nextPageToken && (
                            <button type="button" onClick={loadNextUsers}>
                                Load more users
                            </button>
                        )}
                    </section>

                    <section className="admin__section">
                        <h2>{editingProductId ? 'Edit product' : 'Add a product'}</h2>
                        <form className="admin__productForm" onSubmit={handleProductSubmit}>
                            <label>
                                Product name
                                <input
                                    value={productForm.title}
                                    onChange={(event) => setProductForm({
                                        ...productForm,
                                        title: event.target.value,
                                    })}
                                    minLength="2"
                                    maxLength="160"
                                    required
                                />
                            </label>
                            <label>
                                Category
                                <input
                                    value={productForm.category}
                                    onChange={(event) => setProductForm({
                                        ...productForm,
                                        category: event.target.value,
                                    })}
                                    maxLength="50"
                                    required
                                />
                            </label>
                            <label>
                                Price (USD)
                                <input
                                    type="number"
                                    value={productForm.price}
                                    onChange={(event) => setProductForm({
                                        ...productForm,
                                        price: event.target.value,
                                    })}
                                    min="0.01"
                                    max="999999.99"
                                    step="0.01"
                                    required
                                />
                            </label>
                            <label>
                                Rating
                                <select
                                    value={productForm.rating}
                                    onChange={(event) => setProductForm({
                                        ...productForm,
                                        rating: event.target.value,
                                    })}
                                >
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <option key={rating} value={rating}>{rating}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="admin__imageField">
                                Image URL
                                <input
                                    type="url"
                                    value={productForm.image}
                                    onChange={(event) => setProductForm({
                                        ...productForm,
                                        image: event.target.value,
                                    })}
                                    required
                                />
                            </label>
                            <div className="admin__formActions">
                                <button type="submit" disabled={savingProduct}>
                                    {savingProduct
                                        ? 'Saving...'
                                        : (editingProductId ? 'Save changes' : 'Add product')}
                                </button>
                                {editingProductId && (
                                    <button type="button" onClick={cancelEdit}>
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>

                        <h2>Products ({products.length})</h2>
                        <div className="admin__tableWrap">
                            <table className="admin__table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Category</th>
                                        <th>Price</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((product) => (
                                        <tr key={product.id}>
                                            <td>
                                                <div className="admin__productCell">
                                                    <img src={product.image} alt="" />
                                                    <span>{product.title}</span>
                                                </div>
                                            </td>
                                            <td>{product.category}</td>
                                            <td>${Number(product.price).toFixed(2)}</td>
                                            <td className="admin__actions">
                                                <button
                                                    type="button"
                                                    onClick={() => editProduct(product)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteProduct(product)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {!products.length && <p>No products found.</p>}
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}

export default Admin;
