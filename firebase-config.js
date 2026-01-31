// ============================================
// 🔥 Firebase Configuration
// ============================================

// استبدل القيم التالية بقيمك الخاصة من Firebase Console
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// تهيئة Firebase
firebase.initializeApp(firebaseConfig);

// الحصول على المراجع
const database = firebase.database();
const storage = firebase.storage();

// ============================================
// 📊 Database Structure (Realtime Database)
// ============================================

/*
لخصها/
├── teachers/
│   └── {teacherId}/
│       ├── firstName: "محمد"
│       ├── lastName: "أحمد"
│       ├── phone: "01012345678"
│       ├── codeHash: "hash..."
│       ├── avatarUrl: "https://..."
│       └── createdAt: timestamp
│
├── students/
│   └── {studentId}/
│       ├── firstName: "علي"
│       ├── middleName: "محمود"
│       ├── lastName: "حسن"
│       ├── phone: "01012345678"
│       ├── codeHash: "hash..."
│       └── createdAt: timestamp
│
├── units/
│   └── {unitId}/
│       ├── teacherId: "teacher123"
│       ├── title: "الوحدة الأولى"
│       ├── description: "..."
│       ├── orderIndex: 0
│       └── createdAt: timestamp
│
├── lessons/
│   └── {lessonId}/
│       ├── unitId: "unit123"
│       ├── title: "الدرس الأول"
│       ├── description: "..."
│       ├── orderIndex: 0
│       └── createdAt: timestamp
│
├── videos/
│   └── {videoId}/
│       ├── lessonId: "lesson123"
│       ├── teacherId: "teacher123"
│       ├── title: "شرح الدرس"
│       ├── description: "..."
│       ├── videoUrl: "https://..."
│       ├── thumbnailUrl: "https://..."
│       ├── duration: 3600
│       ├── isPaid: false
│       ├── price: 0
│       ├── orderIndex: 0
│       ├── views: 0
│       └── createdAt: timestamp
│
├── purchaseRequests/
│   └── {requestId}/
│       ├── studentId: "student123"
│       ├── videoId: "VID-123456"
│       ├── walletType: "vodafone"
│       ├── phoneNumber: "01012345678"
│       ├── receiptUrl: "https://..."
│       ├── status: "pending"
│       ├── accessCode: null
│       ├── createdAt: timestamp
│       └── updatedAt: timestamp
│
└── notifications/
    └── {notificationId}/
        ├── userId: "user123"
        ├── userType: "student"
        ├── title: "عنوان الإشعار"
        ├── message: "نص الإشعار"
        ├── type: "success"
        ├── isRead: false
        ├── link: null
        └── createdAt: timestamp
*/

// ============================================
// 🔒 Firebase Security Rules
// ============================================

/*
قم بنسخ هذه القواعد في Firebase Console > Realtime Database > Rules:

{
  "rules": {
    "teachers": {
      "$teacherId": {
        ".read": true,
        ".write": "auth != null"
      }
    },
    "students": {
      "$studentId": {
        ".read": true,
        ".write": "auth != null"
      }
    },
    "units": {
      ".read": true,
      "$unitId": {
        ".write": "auth != null"
      }
    },
    "lessons": {
      ".read": true,
      "$lessonId": {
        ".write": "auth != null"
      }
    },
    "videos": {
      ".read": true,
      "$videoId": {
        ".write": "auth != null",
        "views": {
          ".write": true
        }
      }
    },
    "purchaseRequests": {
      "$requestId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    },
    "notifications": {
      "$notificationId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}
*/

// ============================================
// 🗄️ Storage Rules
// ============================================

/*
قم بنسخ هذه القواعد في Firebase Console > Storage > Rules:

rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // الصور الشخصية
    match /avatars/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // الفيديوهات
    match /videos/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // الصور المصغرة
    match /thumbnails/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // إيصالات الدفع
    match /receipts/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
  }
}
*/

console.log('✅ Firebase configuration loaded');
