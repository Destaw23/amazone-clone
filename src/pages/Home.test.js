import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import Home from './Home';
import { StateProvider } from '../state/StateProvider';
import reducer, { initialState } from '../state/reducer';
import axios from '../services/axios';

jest.mock('../services/axios', () => ({
    get: jest.fn(),
}));

const products = [
    { id: 'garmin', title: 'Garmin vivomove Style', price: 356.06, rating: 4, category: 'Electronics', image: 'https://example.com/watch.jpg' },
    { id: 'book-java', title: 'Core Java Fundamentals', price: 17.99, rating: 4, category: 'Books', image: 'https://example.com/book.jpg' },
    { id: 'book-startup', title: 'The Lean Startup', price: 1999, rating: 5, category: 'Books', image: 'https://example.com/startup.jpg' },
];

const renderHome = (searchQuery = '') => render(
    <StateProvider
        reducer={reducer}
        initialState={{ ...initialState, searchQuery }}
    >
        <Home />
    </StateProvider>
);

beforeEach(() => {
    axios.get.mockResolvedValue({ data: products });
});

test('search filters products by title and shows an empty state for no matches', async () => {
    renderHome('garmin');

    expect(await screen.findByText(/Garmin vivomove Style/i)).toBeInTheDocument();
    expect(screen.getByText('1 product')).toBeInTheDocument();
});

test('search displays an empty state when no products match', async () => {
    renderHome('not a product');

    expect(await screen.findByRole('status')).toHaveTextContent(/No products match your search/i);
});

test('category and price controls filter and sort the catalog', async () => {
    renderHome();

    await screen.findByText('Garmin vivomove Style');
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Books' } });
    expect(screen.getByText('2 products')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'price-low' } });

    const productTitles = Array.from(document.querySelectorAll('.product__info > p:first-child'))
        .map((element) => element.textContent);
    expect(productTitles[0]).toMatch(/Core Java/i);
});
