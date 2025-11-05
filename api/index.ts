import 'dotenv/config';
import axios, { AxiosInstance } from 'axios';

const apiClientDisplay: AxiosInstance = axios.create({
    baseURL: process.env.DISPLAYS_URL,
    headers: {
        Authorization: `Bearer ${process.env.DISPLAYS_TOKEN}`
    }
});


export { apiClientDisplay };
