package com.designmarketplace.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductImageStorageTests {

    @TempDir
    Path temporaryDirectory;

    @Test
    void rejectsNonImageFileRegardlessOfClaimedContentType() {
        ProductImageStorageService storage = new ProductImageStorageService(
                temporaryDirectory.toString()
        );
        MockMultipartFile file = new MockMultipartFile(
                "image",
                "picture.png",
                "image/png",
                "not an image".getBytes()
        );

        assertThrows(IllegalArgumentException.class, () -> storage.store(file));
    }

    @Test
    void rejectsAnImageLargerThanTheConfiguredMaximum() {
        ProductImageStorageService storage = new ProductImageStorageService(
                temporaryDirectory.toString()
        );
        MockMultipartFile file = new MockMultipartFile(
                "image",
                "large.png",
                "image/png",
                new byte[(int) ProductImageStorageService.MAX_IMAGE_SIZE + 1]
        );

        assertThrows(IllegalArgumentException.class, () -> storage.store(file));
    }

    @Test
    void storesValidPdfSourceWithGeneratedFileName() throws Exception {
        ProductImageStorageService storage = new ProductImageStorageService(
                temporaryDirectory.toString()
        );
        MockMultipartFile file = new MockMultipartFile(
                "source",
                "design.pdf",
                "application/pdf",
                "%PDF-1.7\nsource".getBytes()
        );

        ProductImageStorageService.StoredProductImage stored = storage.storeSource(file);

        assertEquals("design.pdf", stored.originalFileName());
        assertEquals("application/pdf", stored.mimeType());
        assertTrue(Files.exists(storage.getStoredPath(stored.storedFileName())));
    }

    @Test
    void rejectsUnsupportedSourceExtensionsAndInvalidSignatures() {
        ProductImageStorageService storage = new ProductImageStorageService(
                temporaryDirectory.toString()
        );
        MockMultipartFile unsupported = new MockMultipartFile(
                "source",
                "program.exe",
                "application/octet-stream",
                "MZ fake executable".getBytes()
        );
        MockMultipartFile invalidPdf = new MockMultipartFile(
                "source",
                "design.pdf",
                "application/pdf",
                "not a pdf".getBytes()
        );

        assertThrows(IllegalArgumentException.class, () -> storage.storeSource(unsupported));
        assertThrows(IllegalArgumentException.class, () -> storage.storeSource(invalidPdf));
    }

    @Test
    void resolvesDatabaseRelativePreviewPathsInsideStorageRoot() throws Exception {
        ProductImageStorageService storage = new ProductImageStorageService(
                temporaryDirectory.toString()
        );
        Path previewPath = temporaryDirectory
                .resolve("products")
                .resolve("89")
                .resolve("previews")
                .resolve("image-01.jpg");
        Files.createDirectories(previewPath.getParent());
        Files.write(previewPath, new byte[] {1, 2, 3});

        assertEquals(previewPath, storage.getStoredPath("products/89/previews/image-01.jpg"));
        assertTrue(Files.exists(storage.getStoredPath("products/89/previews/image-01.jpg")));
    }

    @Test
    void rejectsDatabaseAssetPathsThatEscapeStorageRoot() {
        ProductImageStorageService storage = new ProductImageStorageService(
                temporaryDirectory.toString()
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> storage.getStoredPath("products/89/previews/../../secrets.jpg")
        );
    }
}
