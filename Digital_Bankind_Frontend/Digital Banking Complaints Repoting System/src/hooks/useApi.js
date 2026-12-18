import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api/client";

// Small GET helper: const { data, loading, error, reload } = useApi("/analytics/admin", params)
const useApi = (url, params) => {
    const [state, setState] = useState({ data: null, loading: true, error: null, raw: null });
    const key = JSON.stringify(params || {});

    const load = useCallback(async () => {
        setState((s) => ({ ...s, loading: true, error: null }));
        try {
            const res = await api.get(url, { params: JSON.parse(key) });
            setState({ data: res.data.data, raw: res.data, loading: false, error: null });
        } catch (error) {
            setState({ data: null, raw: null, loading: false, error: errorMessage(error) });
        }
    }, [url, key]);

    useEffect(() => {
        load();
    }, [load]);

    return { ...state, reload: load };
};

export default useApi;
