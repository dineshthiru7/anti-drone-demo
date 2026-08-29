# School & College CRM — Face + Fingerprint Attendance Integration

## 1. Objective

Integrate face-recognition and fingerprint attendance hardware with the existing:

- Backend: Java + Spring Boot
- Frontend: React
- Database: MySQL/PostgreSQL (adapt SQL as needed)

The recommended architecture is to let the biometric device perform biometric matching and let the CRM receive the recognized `deviceUserId` and attendance event.

> **Important:** Do not assume the JSON below is the native API format of a particular biometric vendor. These JSON structures define the CRM's internal API contract. A vendor adapter should translate the hardware's actual API/SDK payload into this standard format.

---

# 2. Recommended Architecture

```text
                    SCHOOL / COLLEGE CRM
                 React + Spring Boot
                         |
                         | REST API
                         v
                Biometric Integration
                         |
              +----------+----------+
              |                     |
              v                     v
        Face Device          Fingerprint Device
              |                     |
              +----------+----------+
                         |
                  Attendance Event
                         |
                         v
                    Database
```

For production, use a vendor adapter:

```text
Vendor Hardware
      |
      v
Vendor Adapter
      |
      v
Standard Biometric Event
      |
      v
Attendance Service
      |
      v
Database
      |
      v
React Dashboard
```

---

# 3. Core Concept

The biometric device should normally maintain the actual face/fingerprint template.

The CRM maintains the relationship:

```text
Student
   |
   +--> biometricUserId
            |
            +--> Face
            |
            +--> Fingerprint
            |
            +--> Device
```

Example:

```text
Student ID       = 10025
Register Number  = 22CS104
Name             = Arun Kumar
Biometric User ID = BIO-10025
```

When the student scans:

```text
Face/Fingerprint
       |
       v
Biometric Device
       |
       v
Recognizes BIO-10025
       |
       v
Spring Boot
       |
       v
Student ID = 10025
       |
       v
Attendance
```

---

# 4. API Endpoints

Recommended endpoints:

```text
POST   /api/biometric/devices
GET    /api/biometric/devices

POST   /api/biometric/enroll/face
POST   /api/biometric/enroll/fingerprint

DELETE /api/biometric/enroll/{studentId}

POST   /api/biometric/attendance

GET    /api/attendance/today
GET    /api/attendance/student/{studentId}
GET    /api/attendance/date/{date}
```

---

# 5. Face Enrollment

## Endpoint

```http
POST /api/biometric/enroll/face
```

## Request

```json
{
  "studentId": 10025,
  "registerNumber": "22CS104",
  "deviceId": "FACE-DEVICE-001",
  "deviceUserId": "BIO-10025",
  "name": "Arun Kumar"
}
```

## Flow

```text
React
  |
  v
Spring Boot
  |
  v
Face Device
  |
  v
Camera captures face
  |
  v
Device creates face template
  |
  v
Device stores BIO-10025
  |
  v
CRM stores student/device mapping
```

## CRM mapping

```json
{
  "studentId": 10025,
  "biometricType": "FACE",
  "deviceUserId": "BIO-10025",
  "deviceId": "FACE-DEVICE-001"
}
```

---

# 6. Fingerprint Enrollment

## Endpoint

```http
POST /api/biometric/enroll/fingerprint
```

## Request

```json
{
  "studentId": 10025,
  "registerNumber": "22CS104",
  "deviceId": "FP-DEVICE-001",
  "deviceUserId": "BIO-10025",
  "finger": "RIGHT_THUMB"
}
```

The hardware performs:

```text
Finger
   |
   v
Fingerprint Scanner
   |
   v
Fingerprint template extraction
   |
   v
Store/register BIO-10025
```

## Multiple fingerprints

A student can register multiple fingers:

```json
{
  "studentId": 10025,
  "deviceUserId": "BIO-10025",
  "fingerprints": [
    "RIGHT_THUMB",
    "RIGHT_INDEX",
    "LEFT_THUMB"
  ]
}
```

Recommended supported values:

```text
RIGHT_THUMB
RIGHT_INDEX
RIGHT_MIDDLE
RIGHT_RING
RIGHT_LITTLE

LEFT_THUMB
LEFT_INDEX
LEFT_MIDDLE
LEFT_RING
LEFT_LITTLE
```

---

# 7. Face Recognition Attendance

## Endpoint

```http
POST /api/biometric/attendance
```

## Request

```json
{
  "deviceId": "FACE-DEVICE-001",
  "deviceUserId": "BIO-10025",
  "biometricType": "FACE",
  "eventType": "ATTENDANCE",
  "timestamp": "2026-08-29T09:02:31+05:30",
  "confidence": 98.7
}
```

## Processing

```text
Student looks at camera
       |
       v
Face detection
       |
       v
Face matching
       |
       v
BIO-10025
       |
       v
Spring Boot
       |
       v
Find student
       |
       v
Student 10025
       |
       v
Create attendance
```

---

# 8. Fingerprint Recognition Attendance

## Endpoint

```http
POST /api/biometric/attendance
```

## Request

```json
{
  "deviceId": "FP-DEVICE-001",
  "deviceUserId": "BIO-10025",
  "biometricType": "FINGERPRINT",
  "finger": "RIGHT_THUMB",
  "eventType": "ATTENDANCE",
  "timestamp": "2026-08-29T09:03:12+05:30",
  "confidence": 99.2
}
```

## Processing

```text
Student places finger
       |
       v
Fingerprint scanner
       |
       v
Device recognizes BIO-10025
       |
       v
Spring Boot
       |
       v
Student 10025
       |
       v
Attendance PRESENT
```

---

# 9. Database Design

## Students

Use the existing `students` table.

Example:

```text
students
--------------------------------
id
name
register_number
class_id
department_id
...
```

## Student Biometrics

Create a separate table.

```sql
CREATE TABLE student_biometrics (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,

    student_id BIGINT NOT NULL,

    biometric_type VARCHAR(30) NOT NULL,

    finger_position VARCHAR(30),

    template_data TEXT,

    device_user_id VARCHAR(100) NOT NULL,

    device_id VARCHAR(100),

    created_at TIMESTAMP,
    updated_at TIMESTAMP,

    CONSTRAINT fk_student_biometric_student
        FOREIGN KEY (student_id)
        REFERENCES students(id)
);
```

> If PostgreSQL is used, change `AUTO_INCREMENT` to an appropriate identity/sequence strategy.

## Attendance

```sql
CREATE TABLE attendance (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,

    student_id BIGINT NOT NULL,

    attendance_date DATE NOT NULL,

    attendance_time TIMESTAMP NOT NULL,

    method VARCHAR(30) NOT NULL,

    device_id VARCHAR(100),

    status VARCHAR(30) NOT NULL,

    confidence DECIMAL(5,2),

    created_at TIMESTAMP,

    CONSTRAINT fk_attendance_student
        FOREIGN KEY (student_id)
        REFERENCES students(id)
);
```

## Biometric Devices

```sql
CREATE TABLE biometric_devices (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,

    device_id VARCHAR(100) NOT NULL UNIQUE,

    device_name VARCHAR(150),

    device_type VARCHAR(50),

    vendor VARCHAR(100),

    ip_address VARCHAR(100),

    port INTEGER,

    location VARCHAR(200),

    status VARCHAR(30),

    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
```

---

# 10. Example Database Relationship

```text
STUDENT
--------------------------------
10025 | Arun Kumar | 22CS104
```

```text
STUDENT_BIOMETRICS
---------------------------------------------------------
id | student_id | type         | finger       | deviceUser
---------------------------------------------------------
1  | 10025      | FACE         | NULL         | BIO-10025
2  | 10025      | FINGERPRINT  | RIGHT_THUMB  | BIO-10025
3  | 10025      | FINGERPRINT  | LEFT_THUMB   | BIO-10025
```

Attendance:

```text
ATTENDANCE
------------------------------------------------------------
student | date       | time     | method       | status
------------------------------------------------------------
10025   | 2026-08-29 | 09:02:31 | FACE         | PRESENT
10026   | 2026-08-29 | 09:03:12 | FINGERPRINT  | PRESENT
```

---

# 11. Spring Boot DTOs

## Biometric Attendance Request

```java
public class BiometricAttendanceRequest {

    private String deviceId;

    private String deviceUserId;

    private AttendanceMethod biometricType;

    private String eventType;

    private LocalDateTime timestamp;

    private BigDecimal confidence;

    private String finger;

    // getters and setters
}
```

## Attendance Method

```java
public enum AttendanceMethod {

    FACE,
    FINGERPRINT,
    MANUAL
}
```

## Attendance Status

```java
public enum AttendanceStatus {

    PRESENT,
    LATE,
    ABSENT
}
```

---

# 12. Spring Boot Controller

```java
@RestController
@RequestMapping("/api/biometric")
public class BiometricController {

    private final AttendanceService attendanceService;

    public BiometricController(
            AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/attendance")
    public ResponseEntity<?> receiveAttendance(
            @RequestBody BiometricAttendanceRequest request) {

        attendanceService.processAttendance(request);

        return ResponseEntity.ok(
                Map.of(
                    "success", true,
                    "message", "Attendance recorded"
                )
        );
    }
}
```

---

# 13. Attendance Processing

Basic implementation:

```java
@Service
public class AttendanceService {

    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;

    public void processAttendance(
            BiometricAttendanceRequest request) {

        Student student = studentRepository
                .findByBiometricUserId(
                        request.getDeviceUserId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Student not found"));

        LocalDate date =
                request.getTimestamp().toLocalDate();

        boolean alreadyMarked =
                attendanceRepository
                    .existsByStudentIdAndAttendanceDate(
                        student.getId(),
                        date);

        if (alreadyMarked) {
            return;
        }

        Attendance attendance = new Attendance();

        attendance.setStudentId(student.getId());
        attendance.setAttendanceDate(date);
        attendance.setAttendanceTime(
                request.getTimestamp());

        attendance.setMethod(
                request.getBiometricType());

        attendance.setDeviceId(
                request.getDeviceId());

        attendance.setStatus(
                AttendanceStatus.PRESENT);

        attendance.setConfidence(
                request.getConfidence());

        attendanceRepository.save(attendance);
    }
}
```

---

# 14. Important: Avoid Duplicate Attendance

A student may scan multiple times.

Example:

```text
09:01 Face scan
09:02 Face scan
09:03 Fingerprint scan
09:04 Face scan
```

Your system should not create four attendance records if the business rule is one daily attendance.

Recommended approach:

```text
Student + Date + Attendance Session
```

For example:

```text
10025 + 2026-08-29 = one attendance record
```

If your college needs:

- IN
- OUT
- Break
- Re-entry

then use attendance events instead:

```text
09:01 IN
12:30 OUT
13:15 IN
17:05 OUT
```

In that case, do not use only a simple `exists(studentId, date)` check.

---

# 15. Biometric Provider Interface

Do not tightly couple the CRM to one hardware vendor.

Create:

```java
public interface BiometricProvider {

    void connect();

    void syncUsers();

    void syncAttendance();

    void registerUser(Long studentId);

    void removeUser(Long studentId);
}
```

Vendor implementation:

```java
@Component
public class VendorBiometricProvider
        implements BiometricProvider {

    @Override
    public void connect() {
        // Vendor SDK/API connection
    }

    @Override
    public void syncUsers() {
        // Synchronize students to device
    }

    @Override
    public void syncAttendance() {
        // Download/pull attendance
    }

    @Override
    public void registerUser(Long studentId) {
        // Register user in biometric device
    }

    @Override
    public void removeUser(Long studentId) {
        // Remove user from device
    }
}
```

This allows:

```text
Vendor A
Vendor B
Vendor C
        |
        v
BiometricProvider
        |
        v
AttendanceService
```

---

# 16. Enrollment Architecture

## Face

```text
Admin React UI
      |
      | POST /enroll/face
      v
Spring Boot
      |
      v
Vendor API/SDK
      |
      v
Face Device
      |
      v
Student looks at camera
      |
      v
Face template created
      |
      v
Device stores BIO-10025
      |
      v
CRM stores mapping
```

## Fingerprint

```text
Admin React UI
      |
      | POST /enroll/fingerprint
      v
Spring Boot
      |
      v
Vendor API/SDK
      |
      v
Fingerprint Device
      |
      v
Student places finger
      |
      v
Fingerprint template created
      |
      v
Device stores BIO-10025
      |
      v
CRM stores mapping
```

---

# 17. React Screens

Recommended CRM navigation:

```text
CRM
|
+-- Students
|
+-- Teachers
|
+-- Classes
|
+-- Fees
|
+-- Exams
|
+-- Attendance
|     |
|     +-- Daily Attendance
|     +-- Monthly Report
|     +-- Face Attendance
|     +-- Fingerprint Attendance
|
+-- Biometric Devices
      |
      +-- Devices
      +-- Register Device
      +-- Device Status
```

Student profile:

```text
Student: Arun Kumar
Register No: 22CS104

Biometric
----------------------------
Face
[ Registered ]

Fingerprint
[ RIGHT THUMB - Registered ]
[ LEFT THUMB  - Registered ]

[Enroll Face]
[Enroll Fingerprint]
```

---

# 18. Real-Time Attendance

Recommended:

```text
Biometric Device
       |
       v
Spring Boot
       |
       +--> Database
       |
       +--> WebSocket
               |
               v
             React
```

React can immediately show:

```text
Today's Attendance

09:02 AM
Arun Kumar
22CS104
FACE
PRESENT
```

This avoids repeatedly refreshing the page.

---

# 19. Security

Biometric information is sensitive.

Recommended:

- Use HTTPS.
- Authenticate biometric devices.
- Use device-specific API keys/certificates where supported.
- Encrypt sensitive biometric information at rest.
- Use role-based access control.
- Keep audit logs for enrollment/deletion.
- Do not expose biometric templates through normal student APIs.
- Do not log raw biometric templates.
- Avoid storing raw fingerprint/face images unless there is a clear legal and technical requirement.
- Prefer device-side biometric matching.
- Define retention and deletion policies.
- Obtain appropriate consent/authorization and comply with applicable privacy/data-protection requirements.

---

# 20. Recommended Data Flow

## Enrollment

```text
React
  |
  | Student ID + device
  v
Spring Boot
  |
  | Vendor SDK/API
  v
Biometric Device
  |
  | Face/Fingerprint enrollment
  v
Biometric Template
  |
  v
Device
  |
  +--> Device User ID = BIO-10025
  |
  v
CRM Mapping
```

## Attendance

```text
Student
   |
   v
Face / Fingerprint
   |
   v
Biometric Device
   |
   | Recognizes BIO-10025
   v
Spring Boot
   |
   | Find BIO-10025
   v
Student ID = 10025
   |
   v
Attendance Service
   |
   v
Database
   |
   v
WebSocket
   |
   v
React Dashboard
```

---

# 21. Device Requirements

Before purchasing hardware, confirm that the vendor supports:

- Face recognition
- Fingerprint recognition
- LAN/Wi-Fi
- REST API or SDK
- Real-time attendance push/webhook, or attendance log retrieval
- User synchronization
- Face enrollment
- Fingerprint enrollment
- User deletion
- External user ID
- Device status
- Attendance log synchronization
- Java-compatible SDK/API if possible

Ask the vendor:

> "Can this device integrate with an external Java Spring Boot application using REST API, webhook, TCP protocol, or SDK?"

Also ask:

> "Can I create/update/delete a user and enroll face/fingerprint from an external application?"

---

# 22. Important Vendor Adapter Rule

Never assume a vendor sends:

```json
{
  "deviceUserId": "BIO-10025",
  "biometricType": "FACE"
}
```

The actual vendor might send:

```json
{
  "userId": "BIO-10025",
  "timestamp": "2026-08-29T09:02:31",
  "event": "VERIFY"
}
```

Your adapter converts it:

```text
Vendor Payload
      |
      v
Vendor Adapter
      |
      v
BiometricAttendanceRequest
      |
      v
AttendanceService
```

This keeps the rest of your CRM vendor-independent.

---

# 23. Suggested Development Phases

## Phase 1 — Attendance Database

Implement:

```text
students
student_biometrics
attendance
biometric_devices
```

## Phase 2 — Internal APIs

Implement:

```text
/enroll/face
/enroll/fingerprint
/attendance
```

## Phase 3 — Device Integration

Implement the actual vendor:

```text
Vendor SDK / REST API
        |
        v
BiometricProvider
```

## Phase 4 — Enrollment

Build React screens for:

```text
Enroll Face
Enroll Fingerprint
View biometric status
Delete biometric registration
```

## Phase 5 — Attendance

Implement:

```text
Face attendance
Fingerprint attendance
Duplicate prevention
Late calculation
IN/OUT if required
```

## Phase 6 — Real-Time UI

Add WebSocket:

```text
Device
  ↓
Spring Boot
  ↓
WebSocket
  ↓
React
```

## Phase 7 — Reports

Build:

```text
Daily attendance
Monthly attendance
Class-wise attendance
Student attendance
Late report
Absent report
Face vs fingerprint report
```

---

# 24. Final Recommended Architecture

```text
                         REACT CRM
                            |
             +--------------+--------------+
             |                             |
             v                             v
      Student Management             Attendance UI
             |                             |
             +--------------+--------------+
                            |
                            v
                    SPRING BOOT
                            |
       +--------------------+--------------------+
       |                    |                    |
       v                    v                    v
 Student Service    Biometric Service     Attendance Service
                            |
                     BiometricProvider
                            |
             +--------------+--------------+
             |                             |
             v                             v
       Face Device                 Fingerprint Device
             |                             |
             +--------------+--------------+
                            |
                            v
                       DATABASE
                            |
             +--------------+--------------+
             |                             |
             v                             v
       Student Biometrics             Attendance
```

## Key design decision

The most important decision is:

```text
DO NOT make Spring Boot responsible for
face/fingerprint recognition initially.

LET THE BIOMETRIC HARDWARE DO THE MATCHING.

Spring Boot should:
1. Manage students
2. Manage biometric device IDs
3. Trigger enrollment through vendor API/SDK
4. Receive/synchronize attendance events
5. Map deviceUserId → studentId
6. Store attendance
7. Send real-time updates to React
```

This makes the system easier to deploy, maintain, and extend to multiple biometric hardware vendors.
