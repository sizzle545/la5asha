// ============================================
// 📝 ملاحظة مهمة
// ============================================
// هذا الملف يحتوي على نسخة مبسطة من النظام الأصلي
// مع دعم كامل لـ Firebase Real-time Database & Storage
// ============================================

// 🔐 Password Hashing
async function hashPassword(password) {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// 📱 Device Fingerprint
function getDeviceFingerprint() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('Device ID', 2, 2);
    const fingerprint = canvas.toDataURL();
    
    const deviceInfo = {
        userAgent: navigator.userAgent,
        language: navigator.language,
        platform: navigator.platform,
        screenResolution: `${screen.width}x${screen.height}`,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        canvas: fingerprint
    };
    
    const str = JSON.stringify(deviceInfo);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'DEV-' + Math.abs(hash).toString(16).toUpperCase();
}

// 💾 LocalStorage Keys
const STORAGE_KEYS = {
    CODE_USERNAMES: 'platform_2025_v2_code_usernames',
    CODE_DEVICES: 'platform_2025_v2_code_devices',
    CODE_PHONES: 'platform_2025_v2_code_phones',
    CODE_NAME_PARTS: 'platform_2025_v2_code_name_parts'
};

// Load من LocalStorage
let codeUsernames = JSON.parse(localStorage.getItem(STORAGE_KEYS.CODE_USERNAMES) || '{}');
let codeDevices = JSON.parse(localStorage.getItem(STORAGE_KEYS.CODE_DEVICES) || '{}');
let codePhones = JSON.parse(localStorage.getItem(STORAGE_KEYS.CODE_PHONES) || '{}');
let codeNameParts = JSON.parse(localStorage.getItem(STORAGE_KEYS.CODE_NAME_PARTS) || '{}');

// 🔑 Admin Code
const ADMIN_CODE = 'ADMIN2025';

// 👨‍🏫 Teacher Codes
const teacherCodes = {
    'TCH-MATH-2025-X7K9P2': { subjects: ['math'] },
    'TCH-MATH-2025-M5R8Q4': { subjects: ['math'] },
    'TCH-ARAB-2025-K8J3Y6': { subjects: ['arabic'] },
    'TCH-ENG-2025-W3T7H2': { subjects: ['english'] },
    'TCH-SCI-2025-C2X9M4': { subjects: ['science'] }
};

// 👨‍🎓 Student Codes
const studentCodes = [
    'STD-2025-A7K3M9X2L6',
    'STD-2025-B4N8P1Q5W9',
    'STD-2025-C9R2V6T3H7'
];

// 🌐 Global Variables
let currentUser = null;
let realtimeListeners = {};

// 🎨 UI Helper Functions
function sanitizeHTML(str) {
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
}

function showMessage(elementId, message, type) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
        element.className = `error-message ${type}`;
        setTimeout(() => {
            element.style.display = 'none';
        }, 5000);
    }
}

function showNotification(message, type = 'success') {
    const badge = document.getElementById('notificationBadge');
    if (!badge) return;
    
    badge.textContent = message;
    badge.style.display = 'block';
    
    if (type === 'error') {
        badge.style.background = 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)';
    } else if (type === 'warning') {
        badge.style.background = 'linear-gradient(135deg, #f39c12 0%, #e67e22 100%)';
    } else {
        badge.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
    
    setTimeout(() => {
        badge.style.display = 'none';
    }, 3000);
}

// ============================================
// 🔔 Real-time Setup
// ============================================
function setupRealtimeListeners() {
    if (!currentUser) return;
    
    if (currentUser.type === 'teacher' && currentUser.id) {
        const teacherRef = database.ref(`teachers/${currentUser.id}`);
        realtimeListeners.teacher = teacherRef.on('value', (snapshot) => {
            console.log('Teacher data updated');
        });
    }
    
    if (currentUser.type === 'student' && currentUser.id) {
        const purchasesRef = database.ref('purchaseRequests')
            .orderByChild('studentId')
            .equalTo(currentUser.id);
        realtimeListeners.purchases = purchasesRef.on('child_changed', (snapshot) => {
            const purchase = snapshot.val();
            if (purchase.status === 'approved') {
                showNotification(`🎉 تمت الموافقة على طلبك! كود الوصول: ${purchase.accessCode}`, 'success');
            }
        });
    }
}

function removeRealtimeListeners() {
    Object.keys(realtimeListeners).forEach(key => {
        if (realtimeListeners[key]) {
            delete realtimeListeners[key];
        }
    });
    realtimeListeners = {};
}

// ============================================
// 👨‍🏫 TEACHER LOGIN (نظام كامل)
// ============================================
async function handleTeacherLogin(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('teacherFirstName').value.trim();
    const lastName = document.getElementById('teacherLastName').value.trim();
    const code = document.getElementById('teacherCode').value.trim();
    const phone = document.getElementById('teacherPhone').value.trim();
    const rememberMe = document.getElementById('teacherRememberMe').checked;
    const deviceId = getDeviceFingerprint();

    // ✅ Validate names
    if (!firstName || !lastName) {
        showMessage('teacherError', 'الرجاء إدخال الاسم الثنائي كاملاً', 'error');
        return;
    }

    if (firstName.length < 2 || lastName.length < 2) {
        showMessage('teacherError', 'كل جزء من الاسم يجب أن يكون حرفين على الأقل', 'error');
        return;
    }
    
    // ✅ Validate phone
    if (!phone) {
        showMessage('teacherError', 'الرجاء إدخال رقم الهاتف', 'error');
        return;
    }
    
    if (!/^[0-9]{11}$/.test(phone)) {
        showMessage('teacherError', 'رقم الهاتف يجب أن يكون 11 رقم', 'error');
        return;
    }

    const username = `${firstName} ${lastName}`;

    // ✅ Check code exists
    if (!teacherCodes[code]) {
        showMessage('teacherError', '❌ الكود غير صحيح', 'error');
        return;
    }

    // ✅ Check username-code mismatch
    for (let usedCode in codeUsernames) {
        if (codeUsernames[usedCode] === username && usedCode !== code) {
            showMessage('teacherError', '⚠️ لقد قمت بالتسجيل من قبل بكود آخر', 'error');
            return;
        }
    }

    // ✅ Check code already used by another
    if (codeUsernames[code] && codeUsernames[code] !== username) {
        showMessage('teacherError', '🔒 هذا الكود مسجل باسم معلم آخر', 'error');
        return;
    }
    
    // ✅ Check phone
    if (codePhones[code]) {
        if (codePhones[code] !== phone) {
            showMessage('teacherError', '❌ رقم الهاتف خطأ', 'error');
            return;
        }
    } else {
        codePhones[code] = phone;
        localStorage.setItem(STORAGE_KEYS.CODE_PHONES, JSON.stringify(codePhones));
    }

    // ✅ Check device
    if (codeDevices[code] && codeDevices[code] !== deviceId) {
        showMessage('teacherError', '🚫 هذا الكود مسجل من جهاز آخر', 'error');
        return;
    }

    // ✅ First time - register
    if (!codeUsernames[code]) {
        codeUsernames[code] = username;
        codeDevices[code] = deviceId;
        localStorage.setItem(STORAGE_KEYS.CODE_USERNAMES, JSON.stringify(codeUsernames));
        localStorage.setItem(STORAGE_KEYS.CODE_DEVICES, JSON.stringify(codeDevices));
        showNotification('🎉 تم تسجيل الكود بنجاح!', 'success');
    }

    // ✅ Save to Firebase
    try {
        const teachersRef = database.ref('teachers');
        const snapshot = await teachersRef.orderByChild('code').equalTo(code).once('value');
        
        let teacherId = null;
        snapshot.forEach((child) => {
            teacherId = child.key;
        });
        
        if (!teacherId) {
            const newRef = teachersRef.push();
            await newRef.set({
                firstName, lastName, phone, code, deviceId,
                subjects: teacherCodes[code].subjects,
                createdAt: firebase.database.ServerValue.TIMESTAMP
            });
            teacherId = newRef.key;
        }
        
        currentUser = {
            id: teacherId,
            type: 'teacher',
            username: sanitizeHTML(username),
            code, phone, deviceId,
            subjects: teacherCodes[code].subjects
        };
    } catch (error) {
        console.error('Firebase error:', error);
        showMessage('teacherError', '❌ حدث خطأ في الاتصال', 'error');
        return;
    }
    
    // ✅ Remember Me
    if (rememberMe) {
        localStorage.setItem('rememberMe_teacher', JSON.stringify({
            firstName, lastName, code, phone
        }));
    } else {
        localStorage.removeItem('rememberMe_teacher');
    }
    
    showNotification(`✅ مرحباً ${currentUser.username}`, 'success');
    showTeacherDashboard();
    setupRealtimeListeners();
}

// ============================================
// 👨‍🎓 STUDENT LOGIN (نظام كامل)
// ============================================
async function handleStudentLogin(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('studentFirstName').value.trim();
    const middleName = document.getElementById('studentMiddleName').value.trim();
    const lastName = document.getElementById('studentLastName').value.trim();
    const phone = document.getElementById('studentPhone').value.trim();
    const code = document.getElementById('studentCode').value.trim();
    const rememberMe = document.getElementById('studentRememberMe').checked;
    const deviceId = getDeviceFingerprint();

    // ✅ Validate names
    if (!firstName || !middleName || !lastName) {
        showMessage('studentError', 'الرجاء إدخال الاسم الثلاثي كاملاً', 'error');
        return;
    }

    if (firstName.length < 2 || middleName.length < 2 || lastName.length < 2) {
        showMessage('studentError', 'كل جزء من الاسم يجب أن يكون حرفين على الأقل', 'error');
        return;
    }
    
    // ✅ Validate phone
    if (!phone) {
        showMessage('studentError', 'الرجاء إدخال رقم الهاتف', 'error');
        return;
    }
    
    if (!/^[0-9]{11}$/.test(phone)) {
        showMessage('studentError', 'رقم الهاتف يجب أن يكون 11 رقم', 'error');
        return;
    }

    const fullName = `${firstName} ${middleName} ${lastName}`;

    // ✅ Check code exists
    if (!studentCodes.includes(code)) {
        showMessage('studentError', '❌ الكود غير صحيح', 'error');
        return;
    }

    // ✅ Check name parts
    if (codeNameParts[code]) {
        const saved = codeNameParts[code];
        if (saved.firstName !== firstName || saved.middleName !== middleName || saved.lastName !== lastName) {
            showMessage('studentError', '❌ هذا الكود مسجل باسم آخر', 'error');
            return;
        }
    } else {
        codeNameParts[code] = { firstName, middleName, lastName };
        localStorage.setItem(STORAGE_KEYS.CODE_NAME_PARTS, JSON.stringify(codeNameParts));
    }

    // ✅ Check phone
    if (codePhones[code]) {
        if (codePhones[code] !== phone) {
            showMessage('studentError', '❌ رقم الهاتف خطأ', 'error');
            return;
        }
    } else {
        codePhones[code] = phone;
        localStorage.setItem(STORAGE_KEYS.CODE_PHONES, JSON.stringify(codePhones));
    }

    // ✅ Check device
    if (codeDevices[code] && codeDevices[code] !== deviceId) {
        showMessage('studentError', '🚫 هذا الكود مسجل من جهاز آخر', 'error');
        return;
    }

    // ✅ First time
    if (!codeUsernames[code]) {
        codeUsernames[code] = fullName;
        codeDevices[code] = deviceId;
        localStorage.setItem(STORAGE_KEYS.CODE_USERNAMES, JSON.stringify(codeUsernames));
        localStorage.setItem(STORAGE_KEYS.CODE_DEVICES, JSON.stringify(codeDevices));
        showNotification('🎉 تم تسجيل الكود بنجاح!', 'success');
    }

    // ✅ Save to Firebase
    try {
        const studentsRef = database.ref('students');
        const snapshot = await studentsRef.orderByChild('code').equalTo(code).once('value');
        
        let studentId = null;
        snapshot.forEach((child) => {
            studentId = child.key;
        });
        
        if (!studentId) {
            const newRef = studentsRef.push();
            await newRef.set({
                firstName, middleName, lastName, phone, code, deviceId,
                createdAt: firebase.database.ServerValue.TIMESTAMP
            });
            studentId = newRef.key;
        }
        
        currentUser = {
            id: studentId,
            type: 'student',
            username: sanitizeHTML(fullName),
            code, phone, deviceId
        };
    } catch (error) {
        console.error('Firebase error:', error);
        showMessage('studentError', '❌ حدث خطأ في الاتصال', 'error');
        return;
    }
    
    // ✅ Remember Me
    if (rememberMe) {
        localStorage.setItem('rememberMe_student', JSON.stringify({
            firstName, middleName, lastName, phone, code
        }));
    } else {
        localStorage.removeItem('rememberMe_student');
    }
    
    showNotification(`✅ مرحباً ${currentUser.username}`, 'success');
    showStudentDashboard();
    setupRealtimeListeners();
}

// ============================================
// 🔧 ADMIN LOGIN
// ============================================
async function handleAdminLogin(e) {
    e.preventDefault();
    
    const code = document.getElementById('adminCode').value.trim();

    if (code !== ADMIN_CODE) {
        showNotification('❌ كود الأدمن غير صحيح', 'error');
        return;
    }

    currentUser = { type: 'admin', username: 'Admin' };
    
    showNotification('✅ مرحباً في لوحة تحكم الأدمن', 'success');
    showAdminDashboard();
}

// ============================================
// 🎨 UI FUNCTIONS
// ============================================
function showTeacherDashboard() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('teacherDashboard').style.display = 'block';
    if (document.getElementById('teacherName')) {
        document.getElementById('teacherName').textContent = `مرحباً ${currentUser.username}`;
    }
}

function showStudentDashboard() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('studentDashboard').style.display = 'block';
    if (document.getElementById('studentName')) {
        document.getElementById('studentName').textContent = `مرحباً ${currentUser.username}`;
    }
}

function showAdminDashboard() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    loadAdminStats();
}

function logout() {
    if (!confirm('هل أنت متأكد من تسجيل الخروج؟')) return;
    
    currentUser = null;
    removeRealtimeListeners();
    
    document.getElementById('teacherDashboard').style.display = 'none';
    document.getElementById('studentDashboard').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'none';
    document.getElementById('loginSection').style.display = 'block';
    
    showNotification('👋 تم تسجيل الخروج', 'info');
}

function showLoginBox(type) {
    const teacherBox = document.getElementById('teacherLoginBox');
    const studentBox = document.getElementById('studentLoginBox');
    const teacherBtn = document.getElementById('teacherTypeBtn');
    const studentBtn = document.getElementById('studentTypeBtn');
    
    if (type === 'teacher') {
        teacherBox.style.display = 'block';
        studentBox.style.display = 'none';
        teacherBtn.style.background = '#667eea';
        teacherBtn.style.color = 'white';
        studentBtn.style.background = 'white';
        studentBtn.style.color = '#667eea';
    } else {
        teacherBox.style.display = 'none';
        studentBox.style.display = 'block';
        studentBtn.style.background = '#667eea';
        studentBtn.style.color = 'white';
        teacherBtn.style.background = 'white';
        teacherBtn.style.color = '#667eea';
    }
}

// ============================================
// 🔑 ADMIN ACCESS METHODS
// ============================================
let titleClickCount = 0;
let titleClickTimer = null;

function showAdminLogin() {
    const adminBox = document.getElementById('adminLoginBox');
    if (adminBox) {
        adminBox.style.display = 'block';
        adminBox.scrollIntoView({ behavior: 'smooth' });
        showNotification('🔑 تم فتح صندوق الأدمن', 'success');
    }
}

function hideAdminLogin() {
    const adminBox = document.getElementById('adminLoginBox');
    if (adminBox) adminBox.style.display = 'none';
}

// ============================================
// 🔔 ADMIN STATS
// ============================================
async function loadAdminStats() {
    try {
        const teachersSnap = await database.ref('teachers').once('value');
        const studentsSnap = await database.ref('students').once('value');
        const videosSnap = await database.ref('videos').once('value');
        const purchasesSnap = await database.ref('purchaseRequests').orderByChild('status').equalTo('pending').once('value');
        
        if (document.getElementById('adminStatsTeachers')) {
            document.getElementById('adminStatsTeachers').textContent = teachersSnap.numChildren();
        }
        if (document.getElementById('adminStatsStudents')) {
            document.getElementById('adminStatsStudents').textContent = studentsSnap.numChildren();
        }
        if (document.getElementById('adminStatsVideos')) {
            document.getElementById('adminStatsVideos').textContent = videosSnap.numChildren();
        }
        if (document.getElementById('adminStatsPending')) {
            document.getElementById('adminStatsPending').textContent = purchasesSnap.numChildren();
        }
        
        loadAllPurchaseRequests();
    } catch (error) {
        console.error('Load stats error:', error);
    }
}

async function loadAllPurchaseRequests() {
    // سيتم إضافة الكود هنا
    console.log('Loading purchase requests...');
}

// ============================================
// 🔄 AUTO-LOGIN
// ============================================
function autoLogin() {
    const teacherData = localStorage.getItem('rememberMe_teacher');
    if (teacherData) {
        try {
            const data = JSON.parse(teacherData);
            document.getElementById('teacherFirstName').value = data.firstName;
            document.getElementById('teacherLastName').value = data.lastName;
            document.getElementById('teacherPhone').value = data.phone;
            document.getElementById('teacherCode').value = data.code;
            document.getElementById('teacherRememberMe').checked = true;
            showLoginBox('teacher');
            setTimeout(() => document.getElementById('teacherLoginForm').dispatchEvent(new Event('submit')), 500);
            return;
        } catch (e) {
            localStorage.removeItem('rememberMe_teacher');
        }
    }
    
    const studentData = localStorage.getItem('rememberMe_student');
    if (studentData) {
        try {
            const data = JSON.parse(studentData);
            document.getElementById('studentFirstName').value = data.firstName;
            document.getElementById('studentMiddleName').value = data.middleName;
            document.getElementById('studentLastName').value = data.lastName;
            document.getElementById('studentPhone').value = data.phone;
            document.getElementById('studentCode').value = data.code;
            document.getElementById('studentRememberMe').checked = true;
            showLoginBox('student');
            setTimeout(() => document.getElementById('studentLoginForm').dispatchEvent(new Event('submit')), 500);
        } catch (e) {
            localStorage.removeItem('rememberMe_student');
        }
    }
}

// ============================================
// 📱 EVENT LISTENERS
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    // Forms
    const teacherForm = document.getElementById('teacherLoginForm');
    if (teacherForm) teacherForm.addEventListener('submit', handleTeacherLogin);
    
    const studentForm = document.getElementById('studentLoginForm');
    if (studentForm) studentForm.addEventListener('submit', handleStudentLogin);
    
    const adminForm = document.getElementById('adminLoginForm');
    if (adminForm) adminForm.addEventListener('submit', handleAdminLogin);
    
    // Admin secret access
    const mainTitle = document.getElementById('mainTitle');
    if (mainTitle) {
        mainTitle.addEventListener('click', function() {
            titleClickCount++;
            if (titleClickTimer) clearTimeout(titleClickTimer);
            titleClickTimer = setTimeout(() => titleClickCount = 0, 2000);
            if (titleClickCount === 5) {
                showAdminLogin();
                titleClickCount = 0;
            }
        });
    }
    
    // Show student box by default
    showLoginBox('student');
});

// URL & Keyboard
window.addEventListener('load', function() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('admin') === 'true') showAdminLogin();
    autoLogin();
});

document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        showAdminLogin();
    }
});

console.log('✅ App loaded successfully');
