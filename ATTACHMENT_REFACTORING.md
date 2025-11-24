# Attachment Refactoring Summary

## Overview
Refactored the radiology imaging report attachment functionality to use the standard OpenMRS attachment API instead of the custom complex observation approach.

## Changes Made

### 1. Created `utils.ts`
- **Location**: `packages/esm-radiology-app/src/results/utils.ts`
- **Purpose**: Provides file handling utilities
- **Key Function**: `readFileAsString(file: File)` - Converts File objects to base64 data URL strings using FileReader

### 2. Updated `result-form.resource.ts`
- **Removed Functions**:
  - `uploadAttachment()` - Custom obs-based upload function
  - `getAttachmentsByOrder()` - Query attachments using order UUID in comment field
  - `AttachmentResponse` interface - Old obs-based attachment structure

- **Added/Updated Functions**:
  - `saveProcedureReport()` - Now includes `v=full` query parameter and returns both procedure and order update response
  - `getAttachmentsByEncounter(encounterUuid)` - Query attachments using standard attachment API with encounter filter
  - `Attachment` interface - Standard OpenMRS attachment structure with uuid, bytesContentFamily, bytesMimeType, comment, dateTime

### 3. Updated `result-form.component.tsx`

#### Import Changes
- Added `createAttachment`, `restBaseUrl`, `UploadedFile` from `@openmrs/esm-framework`
- Updated to import `Attachment` type instead of `AttachmentResponse`
- Added import for `readFileAsString` from `./utils`

#### State Changes
- Added `encounterUuid` state to track the encounter from procedure report
- Updated `savedAttachments` type from `AttachmentResponse[]` to `Attachment[]`
- Updated `selectedAttachment` type accordingly

#### Interface Changes
- Updated `AttachmentFile` interface to match `UploadedFile` structure:
  - Added `base64Content?: string`
  - Added `fileDescription?: string`
  - Removed complex obs-related fields

#### Function Changes
- **`handleFilesAdded()`**: New async function that:
  - Validates file types (.jpg, .jpeg, .png)
  - Validates file size (5MB limit)
  - Converts files to base64 using `readFileAsString()`
  - Creates `AttachmentFile` objects with proper structure

- **`onSubmit()`**: Refactored to split payload:
  1. Save procedure report first using `saveProcedureReport()`
  2. Extract encounter UUID from response: `procedureResponse?.procedure?.encounters?.[0]?.uuid`
  3. Upload attachments separately using `createAttachment()` for each file
  4. Only upload attachments if encounter UUID is available
  5. Invalidate both order and attachment caches after success

- **`useEffect()`**: Updated to fetch attachments using `getAttachmentsByEncounter(encounterUuid)`

#### Display Changes
- Updated attachment URLs to use: `${window.openmrsBase}${restBaseUrl}/attachment/${uuid}/bytes`
- Updated property references from `attachment.display` to `attachment.comment` (standard attachment API property)
- Updated property references from `attachment.filename` to `attachment.comment` in modal

## API Endpoints

### Before
- **Upload**: `/ws/rest/v1/obs` (POST with FormData containing file and obs metadata)
- **Fetch**: `/ws/rest/v1/obs?comment=Radiology attachment for order ${orderUuid}&v=full`
- **Display**: Complex obs value links structure

### After
- **Upload**: Uses `createAttachment(patientUuid, uploadedFile)` from framework (internally calls `/ws/rest/v1/attachment`)
- **Fetch**: `/ws/rest/v1/attachment?encounter=${encounterUuid}`
- **Display**: `/ws/rest/v1/attachment/${uuid}/bytes`

## Benefits

1. **Standard Approach**: Uses OpenMRS framework's built-in attachment handling
2. **Better Organization**: Attachments linked to encounters instead of orders via comments
3. **Cleaner Code**: Leverages framework utilities instead of custom implementations
4. **Consistent with Core**: Matches how patient chart handles attachments
5. **Proper Separation**: Form data and attachments use separate endpoints as intended

## Testing Checklist

- [ ] File upload validation (type and size)
- [ ] Multiple file uploads
- [ ] Base64 conversion working correctly
- [ ] Procedure report saves successfully
- [ ] Encounter UUID extracted from response
- [ ] Attachments upload after procedure report
- [ ] Saved attachments display correctly
- [ ] Attachment viewer modal works
- [ ] Error handling for failed uploads
- [ ] Cache invalidation triggers proper refreshes

## Notes

- The encounter UUID is critical for linking attachments. Ensure the procedure API returns encounter information with `v=full` parameter.
- If encounter UUID is not available, attachments won't be uploaded (but procedure report will still save).
- The `createAttachment` function handles the complexity of the attachment API internally.
- File base64 conversion happens before form submission for better error handling.
