import axios from 'axios'
import { auth } from './firebase';

const instance = axios.create({
    baseURL: process.env.REACT_APP_API_BASE_URL || 'https://us-central1-clone-cee90.cloudfunctions.net/api',
});

instance.interceptors.request.use(async (config) => {
    const user = auth.currentUser;
    if (user) {
        config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }
    return config;
});

export default instance;


//http://localhost:5001/clone-885ce/us-central1/api