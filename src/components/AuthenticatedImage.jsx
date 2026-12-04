import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Image, View, Platform } from 'react-native';
import { getAuthToken } from '../services/tokenStorage';
import { isOwnMediaUrl } from '../services/protectedMedia';

const AuthenticatedImage = ({ source, style, onError, ...props }) => {
    const [token, setToken] = useState(null);
    const [isReady, setIsReady] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [webUri, setWebUri] = useState(null);
    const isRemoteImage = typeof source === 'object' && isOwnMediaUrl(source?.uri);

    useEffect(() => {
        let isMounted = true;
        let objectUrl;
        const controller = new AbortController();
        setIsReady(false);
        setWebUri(null);

        if (!isRemoteImage) {
            setIsReady(true);
            return () => { isMounted = false; };
        }

        getAuthToken()
            .then(async storedToken => {
                if (!isMounted) return;
                setToken(storedToken);
                if (Platform.OS === 'web' && storedToken) {
                    const response = await fetch(source.uri, { headers: { Authorization: `Bearer ${storedToken}` }, cache: 'no-store', signal: controller.signal });
                    if (!response.ok) throw new Error('Image indisponible');
                    objectUrl = URL.createObjectURL(await response.blob());
                    if (isMounted) setWebUri(objectUrl);
                    else URL.revokeObjectURL(objectUrl);
                }
            })
            .catch(() => { if (isMounted) setHasError(true); })
            .finally(() => {
                if (isMounted) setIsReady(true);
            });

        return () => {
            isMounted = false;
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [isRemoteImage, source?.uri]);

    useEffect(() => {
        setHasError(false);
    }, [source?.uri]);

    const authenticatedSource = useMemo(() => {
        if (!isRemoteImage) return source;
        if (!token) return null;
        if (Platform.OS === 'web') return webUri ? { uri: webUri } : null;

        return {
            ...source,
            headers: {
                ...source.headers,
                Authorization: `Bearer ${token}`,
            },
        };
    }, [isRemoteImage, source, token, webUri]);

    const handleError = useCallback(event => {
        setHasError(true);
        onError?.(event);
    }, [onError]);

    if ((isRemoteImage && !isReady) || !authenticatedSource || hasError) {
        return <View style={[style, { backgroundColor: 'rgba(148, 163, 184, 0.16)' }]} />;
    }

    return (
        <Image
            source={authenticatedSource}
            style={style}
            fadeDuration={140}
            onError={handleError}
            {...props}
        />
    );
};

export default memo(AuthenticatedImage);
