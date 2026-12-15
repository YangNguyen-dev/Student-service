package com.example.student_service.services.common;

import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Lưu tệp đính kèm (minh chứng đơn nghỉ, khen thưởng/kỷ luật, thông báo) vào thư mục uploads/attachments.
 * Chỉ nhận JPG/PNG/PDF tối đa 5MB; kiểm tra cả phần đầu tệp (magic bytes), không chỉ đuôi tệp.
 * Tệp không phục vụ công khai: mỗi phân hệ tự kiểm tra quyền rồi gọi {@link #download}.
 */
@Service
public class FileStorageService {

    public static final long MAX_BYTES = 5L * 1024 * 1024;

    private static final Map<String, MediaType> TYPES = Map.of(
            "jpg", MediaType.IMAGE_JPEG,
            "jpeg", MediaType.IMAGE_JPEG,
            "png", MediaType.IMAGE_PNG,
            "pdf", MediaType.APPLICATION_PDF);

    private final Path baseDir;

    public FileStorageService(@Value("${app.attachments.dir:uploads/attachments}") String baseDir) {
        this.baseDir = Paths.get(baseDir).toAbsolutePath().normalize();
    }

    /** Thông tin tệp đã lưu: tên lưu trên đĩa (ngẫu nhiên) và tên gốc để hiển thị/tải về. */
    public record StoredFile(String storedName, String originalName) {}

    /** Lưu tệp; trả null nếu không có tệp. */
    public StoredFile store(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) return null;
        if (file.getSize() > MAX_BYTES) throw new ApiException(ErrorCode.FILE_INVALID);
        String original = file.getOriginalFilename() == null ? "tep" : Paths.get(file.getOriginalFilename()).getFileName().toString();
        String ext = extensionOf(original);
        if (!TYPES.containsKey(ext)) throw new ApiException(ErrorCode.FILE_INVALID);
        try (InputStream in = file.getInputStream()) {
            byte[] head = in.readNBytes(8);
            if (!matchesSignature(ext, head)) throw new ApiException(ErrorCode.FILE_INVALID);
        } catch (IOException e) {
            throw new ApiException(ErrorCode.FILE_INVALID);
        }
        String stored = UUID.randomUUID() + "." + ext;
        try {
            Path dir = folderPath(folder);
            Files.createDirectories(dir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, dir.resolve(stored), StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Không lưu được tệp đính kèm", e);
        }
        return new StoredFile(stored, truncate(original, 255));
    }

    public void delete(String folder, String storedName) {
        if (storedName == null) return;
        try {
            Files.deleteIfExists(resolve(folder, storedName));
        } catch (IOException ignored) {
            // Tệp mồ côi không ảnh hưởng nghiệp vụ.
        }
    }

    /** Trả tệp để tải về. Người gọi phải kiểm tra quyền trước. */
    public ResponseEntity<Resource> download(String folder, String storedName, String originalName) {
        if (storedName == null) throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        Path path = resolve(folder, storedName);
        if (!Files.exists(path)) throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        MediaType type = TYPES.getOrDefault(extensionOf(storedName), MediaType.APPLICATION_OCTET_STREAM);
        String name = originalName != null ? originalName : storedName;
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename(name, StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(path));
    }

    private Path folderPath(String folder) {
        if (folder == null || !folder.matches("[a-z-]+")) throw new IllegalArgumentException("Thư mục không hợp lệ");
        return baseDir.resolve(folder).normalize();
    }

    private Path resolve(String folder, String storedName) {
        Path dir = folderPath(folder);
        Path path = dir.resolve(storedName).normalize();
        if (!path.startsWith(dir)) throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        return path;
    }

    static String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    static boolean matchesSignature(String ext, byte[] head) {
        return switch (ext) {
            case "pdf" -> startsWith(head, new byte[]{'%', 'P', 'D', 'F'});
            case "png" -> startsWith(head, new byte[]{(byte) 0x89, 'P', 'N', 'G'});
            case "jpg", "jpeg" -> startsWith(head, new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF});
            default -> false;
        };
    }

    private static boolean startsWith(byte[] data, byte[] prefix) {
        return data.length >= prefix.length && Arrays.equals(Arrays.copyOf(data, prefix.length), prefix);
    }

    private static String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(s.length() - max);
    }
}
