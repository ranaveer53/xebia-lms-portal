"use client";

export async function fetchDbData(collectionKey) {
  throw new Error(`Direct local collection access (${collectionKey}) is disabled. Use backend REST endpoints.`);
}

export async function saveDbData(collectionKey) {
  throw new Error(`Direct local collection write (${collectionKey}) is disabled. Use backend REST endpoints.`);
}

export async function deleteDbRecord(collectionKey) {
  throw new Error(`Direct local collection delete (${collectionKey}) is disabled. Use backend REST endpoints.`);
}
