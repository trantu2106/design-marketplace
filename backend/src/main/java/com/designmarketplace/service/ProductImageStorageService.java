package com.designmarketplace.service;

import com.designmarketplace.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.io.InputStream;
import java.util.UUID;

@Service
public class ProductImageStorageService {

    public static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024;
    public static final long MAX_SOURCE_SIZE = 100 * 1024 * 1024;
    private static final long MAX_IMAGE_PIXELS = 40_000_000L;
    private static final java.util.Set<String> SOURCE_EXTENSIONS =
            java.util.Set.of(".psd", ".ai", ".eps", ".pdf", ".svg", ".zip");
    private final Path storageRoot;
    private final Path productImageDirectory;

    public ProductImageStorageService(
            @Value("${app.storage.location:uploads}") String uploadDirectory
    ) {
        storageRoot = Path.of(uploadDirectory)
                .toAbsolutePath()
                .normalize();
        productImageDirectory = storageRoot.resolve("products").normalize();
    }

    public StoredProductImage store(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn ảnh sản phẩm.");
        }

        if (image.getSize() > MAX_IMAGE_SIZE) {
            throw new IllegalArgumentException("Ảnh sản phẩm không được vượt quá 5 MB.");
        }

        try {
            byte[] content = image.getBytes();
            ImageFormat format = detectImageFormat(content);
            BufferedImage decodedImage = ImageIO.read(new ByteArrayInputStream(content));
            if (decodedImage == null
                    || (long) decodedImage.getWidth() * decodedImage.getHeight() > MAX_IMAGE_PIXELS) {
                throw new IllegalArgumentException("Ảnh không hợp lệ hoặc có kích thước quá lớn.");
            }

            Files.createDirectories(productImageDirectory);
            String storedFileName = UUID.randomUUID() + format.extension();
            Path destination = resolveStoredPath(storedFileName);
            Files.write(destination, content, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);

            String originalFileName = image.getOriginalFilename();
            String safeOriginalFileName = originalFileName == null
                    ? storedFileName
                    : Path.of(originalFileName.replace('\\', '/')).getFileName().toString()
                            .replaceAll("[^A-Za-z0-9._-]", "_");
            if (safeOriginalFileName.isBlank()) {
                safeOriginalFileName = storedFileName;
            }

            return new StoredProductImage(
                    safeOriginalFileName,
                    storedFileName,
                    content.length,
                    format.mimeType()
            );
        } catch (IOException error) {
            throw new UncheckedIOException("Không thể lưu ảnh sản phẩm.", error);
        }
    }

    public StoredProductImage storeSource(MultipartFile source) {
        if (source == null || source.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn file source sản phẩm.");
        }
        if (source.getSize() > MAX_SOURCE_SIZE) {
            throw new IllegalArgumentException("File source không được vượt quá 100 MB.");
        }

        String safeOriginalFileName = sanitizeFileName(source.getOriginalFilename());
        String extension = getExtension(safeOriginalFileName);
        if (!SOURCE_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "File source chỉ hỗ trợ PSD, AI, EPS, PDF, SVG hoặc ZIP."
            );
        }

        try {
            byte[] signature = new byte[8];
            int signatureLength;
            try (InputStream input = source.getInputStream()) {
                signatureLength = input.read(signature);
            }
            String mimeType = validateSourceSignature(extension, signature, signatureLength);

            Files.createDirectories(productImageDirectory);
            String storedFileName = UUID.randomUUID() + extension;
            Path destination = resolveStoredPath(storedFileName);
            try (InputStream input = source.getInputStream()) {
                Files.copy(input, destination);
            }
            return new StoredProductImage(
                    safeOriginalFileName,
                    storedFileName,
                    source.getSize(),
                    mimeType
            );
        } catch (IOException error) {
            throw new UncheckedIOException("Không thể lưu file source sản phẩm.", error);
        }
    }

    public Path getStoredPath(String storedFileName) {
        return resolveStoredPath(storedFileName);
    }

    public void delete(String storedFileName) throws IOException {
        Files.deleteIfExists(resolveStoredPath(storedFileName));
    }

    private Path resolveStoredPath(String storedFileName) {
        if (storedFileName == null) {
            throw new IllegalArgumentException("Đường dẫn ảnh không hợp lệ.");
        }

        Path resolvedPath;
        if (storedFileName.matches(
                "[0-9a-fA-F-]{36}\\.(jpg|png|psd|ai|eps|pdf|svg|zip)"
        )) {
            resolvedPath = productImageDirectory.resolve(storedFileName).normalize();
        } else if (storedFileName.matches(
                "(?i)products/[1-9][0-9]*/(previews|source)/[A-Za-z0-9][A-Za-z0-9._-]*\\.(jpg|jpeg|png|psd|ai|eps|pdf|svg|zip)"
        )) {
            resolvedPath = storageRoot.resolve(storedFileName).normalize();
        } else {
            throw new IllegalArgumentException("Đường dẫn ảnh không hợp lệ.");
        }

        if (!resolvedPath.startsWith(storageRoot)) {
            throw new IllegalArgumentException("Đường dẫn ảnh không hợp lệ.");
        }
        return resolvedPath;
    }

    private ImageFormat detectImageFormat(byte[] content) {
        if (content.length >= 8
                && (content[0] & 0xFF) == 0x89
                && content[1] == 0x50
                && content[2] == 0x4E
                && content[3] == 0x47
                && content[4] == 0x0D
                && content[5] == 0x0A
                && content[6] == 0x1A
                && content[7] == 0x0A) {
            return new ImageFormat(".png", "image/png");
        }
        if (content.length >= 3
                && (content[0] & 0xFF) == 0xFF
                && (content[1] & 0xFF) == 0xD8
                && (content[2] & 0xFF) == 0xFF) {
            return new ImageFormat(".jpg", "image/jpeg");
        }
        throw new IllegalArgumentException("Chỉ chấp nhận ảnh JPG hoặc PNG hợp lệ.");
    }

    private String validateSourceSignature(String extension, byte[] signature, int length) {
        boolean valid = switch (extension) {
            case ".pdf" -> startsWith(signature, length, "%PDF-".getBytes(java.nio.charset.StandardCharsets.US_ASCII));
            case ".zip" -> length >= 4
                    && signature[0] == 'P'
                    && signature[1] == 'K'
                    && ((signature[2] == 3 && signature[3] == 4)
                    || (signature[2] == 5 && signature[3] == 6)
                    || (signature[2] == 7 && signature[3] == 8));
            case ".psd" -> length >= 4
                    && signature[0] == '8' && signature[1] == 'B'
                    && signature[2] == 'P' && signature[3] == 'S';
            case ".ai", ".eps" -> startsWith(signature, length,
                    "%!PS".getBytes(java.nio.charset.StandardCharsets.US_ASCII))
                    || (extension.equals(".ai") && startsWith(
                            signature, length,
                            "%PDF-".getBytes(java.nio.charset.StandardCharsets.US_ASCII)
                    ));
            case ".svg" -> {
                String prefix = new String(signature, 0, Math.max(length, 0),
                        java.nio.charset.StandardCharsets.UTF_8)
                        .replace("\uFEFF", "")
                        .stripLeading()
                        .toLowerCase(java.util.Locale.ROOT);
                yield prefix.startsWith("<svg") || prefix.startsWith("<?xml");
            }
            default -> false;
        };
        if (!valid) {
            throw new IllegalArgumentException("Định dạng file source không hợp lệ.");
        }
        return switch (extension) {
            case ".pdf" -> "application/pdf";
            case ".zip" -> "application/zip";
            case ".ai", ".eps" -> "application/postscript";
            case ".svg" -> "image/svg+xml";
            default -> "application/octet-stream";
        };
    }

    private boolean startsWith(byte[] content, int length, byte[] prefix) {
        if (length < prefix.length) return false;
        for (int index = 0; index < prefix.length; index++) {
            if (content[index] != prefix[index]) return false;
        }
        return true;
    }

    private String sanitizeFileName(String fileName) {
        String safeName = fileName == null
                ? "source"
                : Path.of(fileName.replace('\\', '/')).getFileName().toString()
                        .replaceAll("[^A-Za-z0-9._-]", "_");
        return safeName.isBlank() ? "source" : safeName;
    }

    private String getExtension(String fileName) {
        int dotIndex = fileName.lastIndexOf('.');
        return dotIndex < 0 ? "" : fileName.substring(dotIndex).toLowerCase(java.util.Locale.ROOT);
    }

    private record ImageFormat(String extension, String mimeType) {
    }

    public record StoredProductImage(
            String originalFileName,
            String storedFileName,
            long fileSize,
            String mimeType
    ) {
    }
}
