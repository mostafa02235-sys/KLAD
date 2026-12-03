import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'node:buffer';

// jsdom's Blob cannot be structured-cloned into fake-indexeddb; Node's native Blob can
// (real browsers/WebViews store Blobs in IndexedDB natively).
globalThis.Blob = NodeBlob as unknown as typeof Blob;
