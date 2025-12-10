'use client';

// Use the local dummy EdgeStore provider to avoid runtime init/parsing errors
// during development. The full @edgestore/react provider calls the backend
// `/api/edgestore/init` automatically which can fail in local/dev setups.
// The dummy provider mirrors the shape expected by the app and is safer
// for development without requiring the EdgeStore server to be available.

import { EdgeStoreProvider, useEdgeStore } from '@/components/providers/edge-store-provider';

export { EdgeStoreProvider, useEdgeStore };