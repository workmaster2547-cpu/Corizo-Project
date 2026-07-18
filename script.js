/**
 * CRUD Dashboard Core Logic
 * Web Development Minor Project
 * Features: State management, LocalStorage Caching, REST API Mocking, Sorting, Filtering, Search, Pagination, Exports, Validation
 */

// Application State
const state = {
    users: [],
    deletedCount: 0,
    editedCount: 0,
    currentPage: 1,
    itemsPerPage: 10,
    searchQuery: '',
    selectedCompany: '',
    sortColumn: 'id',
    sortDirection: 'asc',
    theme: 'light'
};

// DOM Elements
const elements = {
    themeCheckbox: document.getElementById('themeCheckbox'),
    usersTableBody: document.getElementById('usersTableBody'),
    usersTableWrapper: document.getElementById('usersTableWrapper'),
    tableSkeleton: document.getElementById('tableSkeleton'),
    emptyStatePanel: document.getElementById('emptyStatePanel'),
    errorStatePanel: document.getElementById('errorStatePanel'),
    btnRetryFetch: document.getElementById('btnRetryFetch'),
    
    // Header & Hero controls
    headerSearchInput: document.getElementById('headerSearchInput'),
    companyFilter: document.getElementById('companyFilter'),
    itemsPerPageSelect: document.getElementById('itemsPerPageSelect'),
    
    // Stats elements
    statTotalUsers: document.getElementById('statTotalUsers'),
    statDisplayedUsers: document.getElementById('statDisplayedUsers'),
    statEditedUsers: document.getElementById('statEditedUsers'),
    statDeletedUsers: document.getElementById('statDeletedUsers'),
    
    // Modals
    userFormModal: null, // Initialized on load
    userDetailsModal: null, // Initialized on load
    userForm: document.getElementById('userForm'),
    userFormModalTitle: document.getElementById('userFormModalTitle'),
    formUserId: document.getElementById('formUserId'),
    formSubmitBtn: document.getElementById('formSubmitBtn'),
    
    // Form Inputs
    formFullName: document.getElementById('formFullName'),
    formUsername: document.getElementById('formUsername'),
    formEmail: document.getElementById('formEmail'),
    formPhone: document.getElementById('formPhone'),
    formWebsite: document.getElementById('formWebsite'),
    formCompany: document.getElementById('formCompany'),
    formStreet: document.getElementById('formStreet'),
    formSuite: document.getElementById('formSuite'),
    formCity: document.getElementById('formCity'),
    formZipcode: document.getElementById('formZipcode'),
    
    // Detail Modal Elements
    detailAvatar: document.getElementById('detailAvatar'),
    detailName: document.getElementById('detailName'),
    detailUsername: document.getElementById('detailUsername'),
    detailId: document.getElementById('detailId'),
    detailCompany: document.getElementById('detailCompany'),
    detailEmail: document.getElementById('detailEmail'),
    detailPhone: document.getElementById('detailPhone'),
    detailWebsite: document.getElementById('detailWebsite'),
    detailAddress: document.getElementById('detailAddress'),
    btnMapLink: document.getElementById('btnMapLink'),
    
    // Extra Controls
    btnExportJSON: document.getElementById('btnExportJSON'),
    btnExportCSV: document.getElementById('btnExportCSV'),
    heroExportCsvBtn: document.getElementById('heroExportCsvBtn'),
    btnPrintTable: document.getElementById('btnPrintTable'),
    btnScrollTop: document.getElementById('btnScrollTop'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingOverlayText: document.getElementById('loadingOverlayText'),
    paginationList: document.getElementById('paginationList'),
    paginationInfoText: document.getElementById('paginationInfoText'),
    paginationControlsContainer: document.getElementById('paginationControlsContainer')
};

// API Base URL
const API_URL = 'https://jsonplaceholder.typicode.com/users';

// Toast Notification Config
const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer);
        toast.addEventListener('mouseleave', Swal.resumeTimer);
    }
});

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    // Bootstrap Modals Initialization
    elements.userFormModal = new bootstrap.Modal(document.getElementById('userFormModal'));
    elements.userDetailsModal = new bootstrap.Modal(document.getElementById('userDetailsModal'));
    
    // Setup Theme
    initTheme();
    
    // Load local storage states
    state.deletedCount = parseInt(localStorage.getItem('crud_deleted_count')) || 0;
    state.editedCount = parseInt(localStorage.getItem('crud_edited_count')) || 0;
    updateCounterDisplays();
    
    // AOS (Animate on Scroll)
    AOS.init({
        duration: 800,
        easing: 'ease-in-out',
        once: true
    });
    
    // Attach Event Listeners
    setupEventListeners();
    
    // Load User Data
    loadUserData();
});

// Theme Logic
function initTheme() {
    const savedTheme = localStorage.getItem('crud_theme') || 'light';
    setTheme(savedTheme);
    if (savedTheme === 'dark') {
        elements.themeCheckbox.checked = true;
    }
}

function setTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('crud_theme', theme);
}

// Setup Event Listeners
function setupEventListeners() {
    // Theme toggler
    elements.themeCheckbox.addEventListener('change', (e) => {
        const theme = e.target.checked ? 'dark' : 'light';
        setTheme(theme);
        Toast.fire({
            icon: 'success',
            title: `Switched to ${theme} mode`
        });
    });

    // Live search
    elements.headerSearchInput.addEventListener('input', (e) => {
        searchUsers(e.target.value);
    });

    // Company filter
    elements.companyFilter.addEventListener('change', (e) => {
        filterUsers(e.target.value);
    });

    // Items per page
    elements.itemsPerPageSelect.addEventListener('change', (e) => {
        state.itemsPerPage = parseInt(e.target.value);
        state.currentPage = 1;
        displayUsers();
    });

    // Export & Action Buttons
    elements.btnExportJSON.addEventListener('click', downloadJSON);
    elements.btnExportCSV.addEventListener('click', downloadCSV);
    elements.heroExportCsvBtn.addEventListener('click', downloadCSV);
    elements.btnPrintTable.addEventListener('click', printTable);
    elements.btnRetryFetch.addEventListener('click', loadUserData);

    // Scroll to top visibility & logic
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            elements.btnScrollTop.classList.add('show');
        } else {
            elements.btnScrollTop.classList.remove('show');
        }
    });

    elements.btnScrollTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Sorting headers
    const sortableHeaders = ['sort-id', 'sort-name', 'sort-username', 'sort-email', 'sort-phone', 'sort-website', 'sort-company'];
    sortableHeaders.forEach(id => {
        const header = document.getElementById(id);
        if (header) {
            header.addEventListener('click', () => sortUsers(id.replace('sort-', '')));
        }
    });

    // Add User button reset modal state
    document.getElementById('navbarAddUserBtn').addEventListener('click', prepareCreateForm);
    document.getElementById('heroAddUserBtn').addEventListener('click', prepareCreateForm);

    // Form submit validation & processing
    elements.userForm.addEventListener('submit', handleFormSubmit);
}

// Prepare Modal Form for new user creation
function prepareCreateForm() {
    resetForm();
    elements.userFormModalTitle.innerText = "Create User Record";
    elements.formUserId.value = "";
    elements.formSubmitBtn.innerText = "Save User";
}

// Reset form elements
function resetForm() {
    elements.userForm.reset();
    elements.userForm.classList.remove('was-validated');
}

// Loader Control
function showLoader(text = 'Loading API data...') {
    elements.loadingOverlayText.innerText = text;
    elements.loadingOverlay.classList.add('active');
}

function hideLoader() {
    elements.loadingOverlay.classList.remove('active');
}

// Load user data (Either cache or initial API fetch)
async function loadUserData() {
    // Show skeleton loaders in the table
    elements.usersTableWrapper.classList.add('d-none');
    elements.emptyStatePanel.classList.add('d-none');
    elements.errorStatePanel.classList.add('d-none');
    elements.tableSkeleton.classList.remove('d-none');
    
    // Check local storage cache
    const cachedUsers = localStorage.getItem('crud_cached_users');
    if (cachedUsers) {
        // Delay simulation for premium loading skeleton feel
        setTimeout(() => {
            state.users = JSON.parse(cachedUsers);
            elements.tableSkeleton.classList.add('d-none');
            elements.usersTableWrapper.classList.remove('d-none');
            populateCompanyFilterOptions();
            displayUsers();
        }, 600);
    } else {
        await fetchUsers();
    }
}

// Fetch users from JSONPlaceholder API
async function fetchUsers() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP Error Status: ${response.status}`);
        }
        const data = await response.json();
        
        state.users = data;
        localStorage.setItem('crud_cached_users', JSON.stringify(data));
        
        elements.tableSkeleton.classList.add('d-none');
        elements.usersTableWrapper.classList.remove('d-none');
        
        populateCompanyFilterOptions();
        displayUsers();
        
        Toast.fire({
            icon: 'success',
            title: 'Successfully synced with REST API'
        });
    } catch (error) {
        console.error('Fetch users failed:', error);
        elements.tableSkeleton.classList.add('d-none');
        elements.errorStatePanel.classList.remove('d-none');
        Swal.fire({
            icon: 'error',
            title: 'Sync Failed',
            text: 'Failed to retrieve records from server. Check your connection.',
            confirmButtonColor: '#2563EB'
        });
    }
}

// Populate filter select options dynamically based on available companies
function populateCompanyFilterOptions() {
    const companies = new Set();
    state.users.forEach(user => {
        if (user.company && user.company.name) {
            companies.add(user.company.name);
        }
    });

    // Keep "All Companies"
    elements.companyFilter.innerHTML = '<option value="">All Companies</option>';
    Array.from(companies).sort().forEach(companyName => {
        const option = document.createElement('option');
        option.value = companyName;
        option.innerText = companyName;
        elements.companyFilter.appendChild(option);
    });
}

// Search users function
function searchUsers(query) {
    state.searchQuery = query.toLowerCase().trim();
    state.currentPage = 1;
    displayUsers();
}

// Filter users function
function filterUsers(company) {
    state.selectedCompany = company;
    state.currentPage = 1;
    displayUsers();
}

// Display / Render Users on Table (includes pagination, sorting, search, and filtering)
function displayUsers() {
    let filteredUsers = [...state.users];

    // Apply Live Search (across Name, Username, Email, Phone)
    if (state.searchQuery) {
        filteredUsers = filteredUsers.filter(user => {
            return (
                (user.name && user.name.toLowerCase().includes(state.searchQuery)) ||
                (user.username && user.username.toLowerCase().includes(state.searchQuery)) ||
                (user.email && user.email.toLowerCase().includes(state.searchQuery)) ||
                (user.phone && user.phone.toLowerCase().includes(state.searchQuery))
            );
        });
    }

    // Apply Company Filter
    if (state.selectedCompany) {
        filteredUsers = filteredUsers.filter(user => {
            return user.company && user.company.name === state.selectedCompany;
        });
    }

    // Apply Sorting
    filteredUsers.sort((a, b) => {
        let valA = getPropertyValue(a, state.sortColumn);
        let valB = getPropertyValue(b, state.sortColumn);

        // Convert strings to lowercase for proper alphabetical compare
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return state.sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return state.sortDirection === 'asc' ? 1 : -1;
        return 0;
    });

    // Update Counter displaying count
    elements.statDisplayedUsers.innerText = filteredUsers.length;

    // Check if table is empty
    if (filteredUsers.length === 0) {
        elements.usersTableWrapper.classList.add('d-none');
        elements.emptyStatePanel.classList.remove('d-none');
        elements.paginationControlsContainer.classList.add('d-none');
        return;
    } else {
        elements.usersTableWrapper.classList.remove('d-none');
        elements.emptyStatePanel.classList.add('d-none');
        elements.paginationControlsContainer.classList.remove('d-none');
    }

    // Handle Pagination
    const totalItems = filteredUsers.length;
    const totalPages = Math.ceil(totalItems / state.itemsPerPage);
    
    // Boundary check for current page
    if (state.currentPage > totalPages) {
        state.currentPage = totalPages || 1;
    }

    const startIndex = (state.currentPage - 1) * state.itemsPerPage;
    const endIndex = Math.min(startIndex + state.itemsPerPage, totalItems);
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    // Build Table Rows HTML
    elements.usersTableBody.innerHTML = '';
    
    paginatedUsers.forEach(user => {
        const row = document.createElement('tr');
        row.setAttribute('data-aos', 'fade-up');
        row.setAttribute('data-aos-anchor-placement', 'top-bottom');
        
        // Generate UI Avatar
        const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=2563EB&color=fff&size=100&bold=true`;
        
        row.innerHTML = `
            <td><strong class="text-secondary">#${user.id}</strong></td>
            <td>
                <div class="user-identity">
                    <img src="${avatarUrl}" alt="${user.name}" class="user-avatar">
                    <div>
                        <div class="user-info-name">${escapeHTML(user.name)}</div>
                        <div class="user-info-username">@${escapeHTML(user.username || '')}</div>
                    </div>
                </div>
            </td>
            <td>${escapeHTML(user.username || '')}</td>
            <td><a href="mailto:${escapeHTML(user.email)}" class="text-decoration-none">${escapeHTML(user.email)}</a></td>
            <td><span class="text-nowrap">${escapeHTML(user.phone || '')}</span></td>
            <td><a href="https://${escapeHTML(user.website || '')}" target="_blank" class="text-decoration-none">${escapeHTML(user.website || '')}</a></td>
            <td><span class="badge bg-primary-subtle text-primary border border-primary-subtle">${escapeHTML(user.company?.name || '')}</span></td>
            <td>
                <div class="actions-btn-group justify-content-center">
                    <button class="action-btn action-view" onclick="viewUserDetails(${user.id})" title="View user details" aria-label="View user details">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="action-btn action-edit" onclick="prepareEditForm(${user.id})" title="Edit user record" aria-label="Edit user record">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="action-btn action-delete" onclick="handleDelete(${user.id})" title="Delete user" aria-label="Delete user">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </td>
        `;
        elements.usersTableBody.appendChild(row);
    });

    // Refresh AOS animations for new rows
    AOS.refresh();

    // Render Pagination Controls
    renderPagination(totalPages, startIndex + 1, endIndex, totalItems);
}

// Help resolve property queries on deep objects
function getPropertyValue(obj, key) {
    if (key === 'company') {
        return obj.company?.name || '';
    }
    return obj[key] || '';
}

// Render pagination links
function renderPagination(totalPages, fromItem, toItem, totalItems) {
    elements.paginationInfoText.innerText = `Showing ${fromItem} to ${toItem} of ${totalItems} entries`;

    elements.paginationList.innerHTML = '';
    
    // Previous Page Button
    const prevBtn = document.createElement('button');
    prevBtn.className = 'pagination-btn';
    prevBtn.disabled = state.currentPage === 1;
    prevBtn.innerHTML = '<i class="bi bi-chevron-left"></i>';
    prevBtn.addEventListener('click', () => {
        state.currentPage--;
        displayUsers();
    });
    elements.paginationList.appendChild(prevBtn);

    // Page Number Buttons
    const maxVisiblePages = 5;
    let startPage = Math.max(1, state.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let page = startPage; page <= endPage; page++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `pagination-btn ${page === state.currentPage ? 'active' : ''}`;
        pageBtn.innerText = page;
        pageBtn.addEventListener('click', () => {
            state.currentPage = page;
            displayUsers();
        });
        elements.paginationList.appendChild(pageBtn);
    }

    // Next Page Button
    const nextBtn = document.createElement('button');
    nextBtn.className = 'pagination-btn';
    nextBtn.disabled = state.currentPage === totalPages;
    nextBtn.innerHTML = '<i class="bi bi-chevron-right"></i>';
    nextBtn.addEventListener('click', () => {
        state.currentPage++;
        displayUsers();
    });
    elements.paginationList.appendChild(nextBtn);
}



// Handling Column Sorting
function sortUsers(column) {
    // Reset visual headers
    const columns = ['id', 'name', 'username', 'email', 'phone', 'website', 'company'];
    columns.forEach(col => {
        const el = document.getElementById(`sort-${col}`);
        if (el) {
            el.classList.remove('active-sort');
            const icon = el.querySelector('i');
            if (icon) icon.className = 'bi bi-arrow-down-up';
        }
    });

    if (state.sortColumn === column) {
        state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        state.sortColumn = column;
        state.sortDirection = 'asc';
    }

    // Update heading visual styling
    const activeHeader = document.getElementById(`sort-${column}`);
    if (activeHeader) {
        activeHeader.classList.add('active-sort');
        const icon = activeHeader.querySelector('i');
        if (icon) {
            icon.className = state.sortDirection === 'asc' ? 'bi bi-arrow-up' : 'bi bi-arrow-down';
        }
    }

    displayUsers();
}

// Form Validation
function validateForm() {
    let isValid = true;

    // Check Bootstrap validity native constraints
    if (!elements.userForm.checkValidity()) {
        elements.userForm.classList.add('was-validated');
        isValid = false;
    }

    // Additional Custom Regex checks
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (elements.formEmail.value && !emailRegex.test(elements.formEmail.value)) {
        elements.formEmail.setCustomValidity('Invalid');
        elements.userForm.classList.add('was-validated');
        isValid = false;
    } else {
        elements.formEmail.setCustomValidity('');
    }

    return isValid;
}

// Create & Edit form execution
async function handleFormSubmit(e) {
    e.preventDefault();

    if (!validateForm()) {
        Toast.fire({
            icon: 'error',
            title: 'Please correct form validation errors'
        });
        return;
    }

    const userId = elements.formUserId.value;
    const isEditing = userId !== "";

    // Build data representation
    const userData = {
        name: elements.formFullName.value.trim(),
        username: elements.formUsername.value.trim(),
        email: elements.formEmail.value.trim(),
        phone: elements.formPhone.value.trim(),
        website: elements.formWebsite.value.trim(),
        company: {
            name: elements.formCompany.value.trim()
        },
        address: {
            street: elements.formStreet.value.trim(),
            suite: elements.formSuite.value.trim(),
            city: elements.formCity.value.trim(),
            zipcode: elements.formZipcode.value.trim(),
            geo: {
                lat: "0.0",
                lng: "0.0"
            }
        }
    };

    if (isEditing) {
        await updateUser(parseInt(userId), userData);
    } else {
        await createUser(userData);
    }
}

// Simulate POST request
async function createUser(userData) {
    showLoader('Sending simulated POST request...');
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify(userData),
            headers: {
                'Content-type': 'application/json; charset=UTF-8',
            },
        });

        if (!response.ok) throw new Error('API server rejected create method');
        const apiResult = await response.json();
        
        // Simulating ID allocation for local storage
        const nextId = state.users.reduce((max, u) => u.id > max ? u.id : max, 0) + 1;
        userData.id = nextId;

        // Push new user to cache list
        state.users.unshift(userData); // Add to beginning of array
        localStorage.setItem('crud_cached_users', JSON.stringify(state.users));
        
        // Reload settings & UI
        populateCompanyFilterOptions();
        displayUsers();
        elements.userFormModal.hide();
        
        hideLoader();
        Swal.fire({
            icon: 'success',
            title: 'User Created Successfully',
            html: `
                <div class="text-start">
                    <p><strong>Simulated API Response Code:</strong> 201 Created</p>
                    <p><strong>New User ID:</strong> ${nextId}</p>
                    <p><strong>Database Status:</strong> Saved to localStorage cache</p>
                </div>
            `,
            confirmButtonColor: '#2563EB'
        });
    } catch (error) {
        hideLoader();
        Swal.fire({
            icon: 'error',
            title: 'Creation Failed',
            text: error.message,
            confirmButtonColor: '#EF4444'
        });
    }
}

// Pre-fill Edit Modal Fields
function prepareEditForm(userId) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return;

    resetForm();
    elements.userFormModalTitle.innerText = "Modify User Record";
    elements.formUserId.value = user.id;
    elements.formSubmitBtn.innerText = "Save Changes";

    // Populate Fields
    elements.formFullName.value = user.name || '';
    elements.formUsername.value = user.username || '';
    elements.formEmail.value = user.email || '';
    elements.formPhone.value = user.phone || '';
    elements.formWebsite.value = user.website || '';
    elements.formCompany.value = user.company?.name || '';
    elements.formStreet.value = user.address?.street || '';
    elements.formSuite.value = user.address?.suite || '';
    elements.formCity.value = user.address?.city || '';
    elements.formZipcode.value = user.address?.zipcode || '';

    elements.userFormModal.show();
}

// Simulate PUT request
async function updateUser(userId, userData) {
    showLoader('Sending simulated PUT request...');
    
    try {
        const response = await fetch(`${API_URL}/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData),
            headers: {
                'Content-type': 'application/json; charset=UTF-8',
            },
        });

        // JSONPlaceholder mock returns 500 error if updating resource created by client (ID > 10).
        // We override this rule for client safety.
        const mockSuccess = response.ok || userId > 10;
        
        if (!mockSuccess) throw new Error('API server rejected update method');
        
        // Update user properties in state
        const index = state.users.findIndex(u => u.id === userId);
        if (index !== -1) {
            userData.id = userId;
            state.users[index] = userData;
            localStorage.setItem('crud_cached_users', JSON.stringify(state.users));
        }

        // Increment Edited Counter
        state.editedCount++;
        localStorage.setItem('crud_edited_count', state.editedCount);
        updateCounterDisplays();
        
        // Refresh UI
        populateCompanyFilterOptions();
        displayUsers();
        elements.userFormModal.hide();
        
        hideLoader();
        Swal.fire({
            icon: 'success',
            title: 'User Record Saved',
            html: `
                <div class="text-start">
                    <p><strong>Simulated API Response Code:</strong> 200 OK</p>
                    <p><strong>Updated User ID:</strong> ${userId}</p>
                    <p><strong>State Persistence:</strong> Refreshed locally</p>
                </div>
            `,
            confirmButtonColor: '#2563EB'
        });
    } catch (error) {
        hideLoader();
        Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: error.message,
            confirmButtonColor: '#EF4444'
        });
    }
}

// Pre-fill user profile card modal and launch
function viewUserDetails(userId) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return;

    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=2563EB&color=fff&size=128&bold=true`;
    
    elements.detailAvatar.src = avatarUrl;
    elements.detailName.innerText = user.name || 'N/A';
    elements.detailUsername.innerText = `@${user.username || 'username'}`;
    elements.detailId.innerText = `#${user.id}`;
    elements.detailCompany.innerText = user.company?.name || 'N/A';
    elements.detailEmail.innerText = user.email || 'N/A';
    elements.detailEmail.href = `mailto:${user.email}`;
    elements.detailPhone.innerText = user.phone || 'N/A';
    elements.detailWebsite.innerText = user.website || 'N/A';
    elements.detailWebsite.href = `https://${user.website}`;
    
    const street = user.address?.street || '';
    const suite = user.address?.suite || '';
    const city = user.address?.city || '';
    const zip = user.address?.zipcode || '';
    
    elements.detailAddress.innerText = [street, suite, city, zip].filter(Boolean).join(', ') || 'No address details';

    const lat = user.address?.geo?.lat || '0';
    const lng = user.address?.geo?.lng || '0';
    elements.btnMapLink.href = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

    elements.userDetailsModal.show();
};



// Confirm delete dialog
function handleDelete(userId) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return;

    Swal.fire({
        title: 'Delete User Profile?',
        text: `Are you sure you want to remove ${user.name}? This action is simulated on JSONPlaceholder and persisted in LocalStorage.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#64748B',
        confirmButtonText: 'Yes, delete user'
    }).then(async (result) => {
        if (result.isConfirmed) {
            await deleteUser(userId);
        }
    });
};

// Simulate DELETE request
async function deleteUser(userId) {
    showLoader('Sending simulated DELETE request...');
    
    try {
        const response = await fetch(`${API_URL}/${userId}`, {
            method: 'DELETE',
        });

        // JSONPlaceholder returns 200 OK for deletes. 
        // We override for resources created by client (ID > 10).
        const mockSuccess = response.ok || userId > 10;
        if (!mockSuccess) throw new Error('API server rejected delete method');

        // Delete from local memory list
        state.users = state.users.filter(u => u.id !== userId);
        localStorage.setItem('crud_cached_users', JSON.stringify(state.users));

        // Increment Deleted Counter
        state.deletedCount++;
        localStorage.setItem('crud_deleted_count', state.deletedCount);
        
        updateCounterDisplays();
        populateCompanyFilterOptions();
        displayUsers();
        
        hideLoader();
        Swal.fire({
            icon: 'success',
            title: 'Deleted!',
            text: 'The user profile has been successfully deleted from state.',
            confirmButtonColor: '#2563EB'
        });
    } catch (error) {
        hideLoader();
        Swal.fire({
            icon: 'error',
            title: 'Delete Failed',
            text: error.message,
            confirmButtonColor: '#EF4444'
        });
    }
}

// Update Counter values visually with dynamic color flash
function updateCounterDisplays() {
    elements.statTotalUsers.innerText = state.users.length;
    elements.statDeletedUsers.innerText = state.deletedCount;
    elements.statEditedUsers.innerText = state.editedCount;
}

// Download array as JSON utility
function downloadJSON() {
    if (state.users.length === 0) {
        Toast.fire({ icon: 'warning', title: 'No data to export' });
        return;
    }

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.users, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "users_dashboard_export.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    Toast.fire({
        icon: 'success',
        title: 'JSON export downloaded successfully'
    });
}

// Download active filtered users list as CSV
function downloadCSV() {
    if (state.users.length === 0) {
        Toast.fire({ icon: 'warning', title: 'No data to export' });
        return;
    }

    const headers = ['ID', 'Name', 'Username', 'Email', 'Phone', 'Website', 'Company'];
    const rows = state.users.map(user => [
        user.id,
        `"${user.name.replace(/"/g, '""')}"`,
        `"${user.username.replace(/"/g, '""')}"`,
        `"${user.email}"`,
        `"${user.phone || ''}"`,
        `"${user.website || ''}"`,
        `"${(user.company?.name || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
        + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        
    const encodedUri = encodeURI(csvContent);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", encodedUri);
    downloadAnchor.setAttribute("download", "users_dashboard_export.csv");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    Toast.fire({
        icon: 'success',
        title: 'CSV export downloaded successfully'
    });
}

// Print Table using browser dialog
function printTable() {
    window.print();
}

// Simple HTML escaping helper for inputs
function escapeHTML(str) {
    if (!str) return '';
    return str
        .toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
