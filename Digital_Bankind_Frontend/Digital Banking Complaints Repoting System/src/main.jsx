import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import store, { persistor } from './Store/index.js'
import { PersistGate } from "redux-persist/integration/react";
import { setupInterceptors } from './api/client.js'
import { logout } from './Store/features/auth/auth.slice.js'

setupInterceptors(store, () => {
    store.dispatch(logout());
    window.location.assign("/login");
});

createRoot(document.getElementById('root')).render(
    <Provider store={store}>
        <BrowserRouter>
            <PersistGate loading={null} persistor={persistor}>
                <App />
            </PersistGate>
        </BrowserRouter>
    </Provider>
)
