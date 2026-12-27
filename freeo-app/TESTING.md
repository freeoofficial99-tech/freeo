# Freeo Test Suite Documentation

## Overview
Comprehensive test suite for the Freeo platform covering unit tests, integration tests, and component tests.

## Test Structure

```
src/
├── lib/
│   ├── __tests__/
│   │   ├── imageUtils.test.ts         # Image compression & validation
│   │   ├── smsService.test.ts         # SMS notifications
│   │   └── adminUtils.test.ts         # Admin utility functions
│   └── data/
│       └── __tests__/
│           ├── mockData.items.test.ts      # Item CRUD operations
│           ├── mockData.profiles.test.ts   # Profile management
│           └── mockData.requests.test.ts   # Request handling
├── __tests__/
│   └── integration/
│       ├── post-item.test.ts              # Complete item posting flow
│       ├── user-registration.test.ts      # Email & phone registration
│       ├── request-approval.test.ts       # Request → approval workflow
│       └── sms-notifications.test.ts      # SMS preferences
└── components/
    └── __tests__/
        ├── StatusBadge.test.tsx           # Status badge rendering
        └── FreeBanner.test.tsx            # Hero banner component
```

## Running Tests

### All Tests
```bash
npm test
```

### Watch Mode (Auto-rerun on changes)
```bash
npm run test:watch
```

### With Coverage Report
```bash
npm run test:coverage
```

### Specific Test Suites
```bash
# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# Component tests only
npm run test:components
```

### Run Single Test File
```bash
npm test imageUtils.test.ts
```

## Test Coverage

### Unit Tests (12 test files)

#### 1. **imageUtils.test.ts** (3 test suites, 8 tests)
- ✅ Format file sizes correctly (bytes, KB, MB)
- ✅ Validate image file types (JPEG, PNG, WebP)
- ✅ Reject non-image files
- ✅ Reject files over 10MB
- ✅ Compress images with canvas API

#### 2. **smsService.test.ts** (4 test suites, 8 tests)
- ✅ Generate item posted messages
- ✅ Generate item requested messages
- ✅ Generate request approved messages
- ✅ Send SMS when enabled
- ✅ Skip SMS when disabled
- ✅ Handle invalid phone numbers
- ✅ Handle empty messages

#### 3. **adminUtils.test.ts** (1 test suite, 4 tests)
- ✅ Calculate 7-day date range
- ✅ Calculate 30-day date range
- ✅ Calculate 90-day date range
- ✅ Default to 30 days for invalid input

#### 4. **mockData.items.test.ts** (8 test suites, 20+ tests)
- ✅ Get all items with filters (category, location, search)
- ✅ Get item by ID
- ✅ Create new items
- ✅ Update existing items
- ✅ Increment view counts
- ✅ Mark items as given
- ✅ Persist to localStorage
- ✅ Filter by user ID
- ✅ Include all statuses option

#### 5. **mockData.profiles.test.ts** (8 test suites, 15+ tests)
- ✅ Get profile by ID, email, phone
- ✅ Create new profiles
- ✅ Update profile data
- ✅ Update SMS preferences
- ✅ Get all profiles
- ✅ Increment given/received counts
- ✅ Persist to localStorage

#### 6. **mockData.requests.test.ts** (5 test suites, 12+ tests)
- ✅ Get requests by item ID
- ✅ Get requests by requester ID
- ✅ Create new requests
- ✅ Update request status (approved/rejected)
- ✅ Count requests per item
- ✅ Persist to localStorage

### Integration Tests (4 test files, 15+ test scenarios)

#### 1. **post-item.test.ts**
Tests complete item posting workflow:
- ✅ User posts item → appears in listings
- ✅ SMS notification sent to giver
- ✅ Item is filterable by category/location
- ✅ Item is searchable
- ✅ Posts without images
- ✅ Tracks giver stats correctly

#### 2. **user-registration.test.ts**
Tests both registration flows:
- ✅ Email/password registration
- ✅ Phone OTP registration
- ✅ Duplicate email prevention
- ✅ Password validation (min 6 chars)
- ✅ Existing phone user sign-in
- ✅ Default preferences for new users

#### 3. **request-approval.test.ts**
Tests full request-to-handover workflow:
- ✅ Request item → Giver receives SMS
- ✅ Giver approves → Requester receives SMS
- ✅ Item status changes: available → reserved → given
- ✅ Multiple requests for same item
- ✅ Reject requests
- ✅ Prevent requesting own items
- ✅ Track requester history
- ✅ Enforce 5 pending requests limit

#### 4. **sms-notifications.test.ts**
Tests SMS notification preferences:
- ✅ SMS enabled by default for new users
- ✅ Toggle SMS on/off
- ✅ Respect preferences when sending
- ✅ Persist preference changes

### Component Tests (2 test files, 10+ tests)

#### 1. **StatusBadge.test.tsx**
- ✅ Render Available status (green)
- ✅ Render Reserved status (amber)
- ✅ Render Given status (gray)
- ✅ Correct styling classes

#### 2. **FreeBanner.test.tsx**
- ✅ Render banner text
- ✅ Render action buttons
- ✅ Render Leaf icon
- ✅ Correct styling
- ✅ Responsive line break

## Coverage Goals

| Category | Target | Current |
|----------|--------|---------|
| Statements | 80% | Running tests will show |
| Branches | 75% | Running tests will show |
| Functions | 80% | Running tests will show |
| Lines | 80% | Running tests will show |

## Key Testing Patterns

### 1. **localStorage Mocking**
Every test clears localStorage before running:
```typescript
beforeEach(() => {
  localStorage.clear()
  jest.clearAllMocks()
})
```

### 2. **Mock Data Isolation**
Tests use the same mock data layer as the app when `NEXT_PUBLIC_USE_MOCK=true`

### 3. **Integration Test Flow**
Integration tests follow real user journeys:
```typescript
// 1. Setup users
// 2. Perform action (post item, request, etc.)
// 3. Verify SMS sent
// 4. Check database state
// 5. Verify UI would show correct data
```

### 4. **Component Testing**
Uses React Testing Library best practices:
- Query by text/role (accessible)
- Avoid implementation details
- Test user-visible behavior

## Continuous Integration

Add to `.github/workflows/test.yml`:
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run test:coverage
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Test Data

All tests use the same demo users from `mockData.ts`:
- **user_01** (Priya Sharma) - Admin, 8 items given, 3 received
- **user_02** (Rajesh Kumar) - 2 items given, 5 received
- **user_03** (Anjali Patel) - 5 items given, 4 received

## Common Test Scenarios

### Create Test Item
```typescript
const item = await mockItems.create({
  giver_id: 'user_01',
  title: 'Test Item',
  description: 'Test description',
  category: 'electronics',
  condition: 'good',
  location: 'Test City, Mumbai',
  images: [],
  status: 'available',
})
```

### Create Test Request
```typescript
const request = await mockRequests.create({
  item_id: item.id,
  requester_id: 'user_02',
  message: 'I need this',
  status: 'pending',
})
```

### Verify SMS Sent
```typescript
const message = generateItemPostedMessage(item.title, item.id)
const result = await sendSMSNotification(phone, message, true)
expect(result.success).toBe(true)
```

## Debugging Tests

### Run with verbose output
```bash
npm test -- --verbose
```

### Run specific test
```bash
npm test -- --testNamePattern="should create a new item"
```

### Debug in VS Code
Add to `.vscode/launch.json`:
```json
{
  "type": "node",
  "request": "launch",
  "name": "Jest Debug",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": ["--runInBand", "--no-cache"],
  "console": "integratedTerminal"
}
```

## Future Test Additions

### High Priority
- [ ] Admin dashboard data fetching tests
- [ ] Search functionality tests
- [ ] Image upload/compression E2E tests
- [ ] Form validation tests

### Medium Priority
- [ ] Header component tests (sign out, navigation)
- [ ] ItemCard component tests
- [ ] Profile page tests
- [ ] Error handling tests

### Low Priority
- [ ] Performance tests
- [ ] Accessibility tests (a11y)
- [ ] Visual regression tests
- [ ] Load testing

## Troubleshooting

### "Cannot find module" errors
```bash
npm install
```

### Tests timing out
Increase timeout in test:
```typescript
it('slow test', async () => {
  // test code
}, 10000) // 10 second timeout
```

### localStorage issues
Check jest.setup.js has the mock:
```typescript
global.localStorage = localStorageMock
```

## Best Practices

1. **Test Naming**: Use descriptive names starting with "should"
2. **Arrange-Act-Assert**: Structure tests in three clear sections
3. **Test Isolation**: Each test should be independent
4. **Mock External Dependencies**: Don't hit real APIs in tests
5. **Test User Behavior**: Not implementation details
6. **Keep Tests Fast**: Unit tests should run in milliseconds
7. **Meaningful Assertions**: Check specific values, not just truthy

## Resources

- [Jest Documentation](https://jestjs.io/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
