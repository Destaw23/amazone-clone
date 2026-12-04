import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Admin from './Admin';
import axios from '../services/axios';
import { StateProvider } from '../state/StateProvider';
import reducer, { initialState } from '../state/reducer';

jest.mock('../services/axios', () => ({
    get: jest.fn(),
    patch: jest.fn(),
}));

const renderAdmin = (user) => render(
    <MemoryRouter>
        <StateProvider
            reducer={reducer}
            initialState={{ ...initialState, authReady: true, user }}
        >
            <Admin />
        </StateProvider>
    </MemoryRouter>
);

beforeEach(() => {
    jest.clearAllMocks();
});

test('does not request admin data for a regular signed-in user', () => {
    renderAdmin({ uid: 'customer-1', email: 'customer@example.com', isAdmin: false });

    expect(screen.getByText('Administrator access required')).toBeInTheDocument();
    expect(axios.get).not.toHaveBeenCalled();
});

test('admins can disable a different user from the dashboard', async () => {
    axios.get.mockImplementation((path) => (
        path === '/admin/users'
            ? Promise.resolve({
                data: {
                    users: [
                        { uid: 'admin-1', email: 'admin@example.com', disabled: false },
                        { uid: 'customer-1', email: 'customer@example.com', disabled: false },
                    ],
                    nextPageToken: null,
                },
            })
            : Promise.resolve({ data: [] })
    ));
    axios.patch.mockResolvedValue({
        data: { uid: 'customer-1', email: 'customer@example.com', disabled: true },
    });

    renderAdmin({ uid: 'admin-1', email: 'admin@example.com', isAdmin: true });

    expect(await screen.findByText('customer@example.com')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Disable' })[1]);
    await waitFor(() => expect(axios.patch).toHaveBeenCalledWith(
        '/admin/users/customer-1',
        { disabled: true }
    ));
    expect(await screen.findByText('customer@example.com account disabled.')).toBeInTheDocument();
});
