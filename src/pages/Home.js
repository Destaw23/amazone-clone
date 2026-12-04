import React, { useEffect, useMemo, useState } from 'react';
import './Home.css';
import Product from '../components/Product';
import { useStateValue } from '../state/StateProvider';
import axios from '../services/axios';

function Home() {
    const [{ searchQuery }] = useStateValue();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [category, setCategory] = useState('All');
    const [sortOrder, setSortOrder] = useState('featured');
    const categories = ['All', ...new Set(products.map((product) => product.category))];

    useEffect(() => {
        let isCurrent = true;
        axios.get('/products')
            .then((response) => {
                if (isCurrent) {
                    setProducts(response.data);
                    setError('');
                }
            })
            .catch((requestError) => {
                if (isCurrent) {
                    setError(
                        requestError.response?.data?.error
                        || 'Unable to load the product catalog.'
                    );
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
    }, []);

    const visibleProducts = useMemo(() => {
        const query = (searchQuery || '').trim().toLowerCase();
        const results = products.filter((product) => {
            const matchesQuery = !query
                || `${product.title} ${product.category}`.toLowerCase().includes(query);
            return matchesQuery && (category === 'All' || product.category === category);
        });

        if (sortOrder === 'price-low') {
            return results.sort((first, second) => first.price - second.price);
        }
        if (sortOrder === 'price-high') {
            return results.sort((first, second) => second.price - first.price);
        }
        return results;
    }, [category, products, searchQuery, sortOrder]);
    const productCount = visibleProducts.length;

    return (
        <main className="home">
            <div className="home__container">
                <img
                    className="home__image"
                    src="https://images-eu.ssl-images-amazon.com/images/G/02/digital/video/merch2016/Hero/Covid19/Generic/GWBleedingHero_ENG_COVIDUPDATE__XSite_1500x600_PV_en-GB._CB428684220_.jpg"
                    alt="Featured products"
                />
                <section className="home__catalog" aria-label="Product catalog">
                    <div className="home__toolbar">
                        <div>
                            <h1>Shop products</h1>
                            <p>{productCount} {productCount === 1 ? 'product' : 'products'}</p>
                        </div>
                        <label>
                            Category
                            <select
                                value={category}
                                onChange={(event) => setCategory(event.target.value)}
                            >
                                {categories.map((item) => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Sort by
                            <select
                                value={sortOrder}
                                onChange={(event) => setSortOrder(event.target.value)}
                            >
                                <option value="featured">Featured</option>
                                <option value="price-low">Price: low to high</option>
                                <option value="price-high">Price: high to low</option>
                            </select>
                        </label>
                    </div>
                    {loading ? (
                        <p role="status">Loading products...</p>
                    ) : error ? (
                        <p className="home__empty" role="alert">{error}</p>
                    ) : visibleProducts.length ? (
                        <div className="home__products">
                            {visibleProducts.map((product) => (
                                <Product key={product.id} {...product} />
                            ))}
                        </div>
                    ) : (
                        <p className="home__empty" role="status">
                            No products match your search. Try another term or category.
                        </p>
                    )}
                </section>
            </div>
        </main>
    );
}

export default Home;
