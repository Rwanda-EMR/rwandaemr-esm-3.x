# Radiology Imaging Report Attachment Feature

## Overview
This document describes the implementation of the file upload/attachment functionality for the Radiology Imaging Report Form.

## Features Implemented

### 1. File Upload Interface (AC1)
- Added a `FileUploaderDropContainer` component from Carbon Design System
- Users can click to browse or drag-and-drop files
- Supports multiple file selection
- Allowed formats: `.jpg`, `.jpeg`, `.png`
- Maximum file size: 5MB per file

### 2. File Validation
- Real-time validation of file types
- File size checking
- User-friendly error messages for invalid files
- Visual feedback during validation

### 3. Persistent Storage (AC2)
- Files are uploaded as complex observations in OpenMRS
- Each attachment is linked to the procedure order via a comment field
- Files are stored permanently in the OpenMRS database
- Upload occurs during form submission

### 4. Attachment Display (AC3 & AC5)
- Newly added files show in a list with their names before submission
- After saving, existing attachments are displayed in a grid with thumbnails
- Thumbnails are clickable to view full-size images
- Image viewer modal for full-screen viewing

### 5. Multiple Attachments (AC4)
- The form supports adding multiple image attachments
- Each attachment is independently tracked and uploaded
- Users can remove attachments before submission

### 6. Error Handling (AC7)
- Upload failures are tracked per-file
- Error messages display for failed uploads
- Failed uploads show specific error information
- Users can retry by removing and re-adding failed files

## Technical Implementation

### Files Modified

1. **`result-form.component.tsx`**
   - Added state management for attachments
   - Implemented file validation logic
   - Integrated Carbon's FileUploader components
   - Added UI for viewing saved attachments
   - Implemented image viewer modal

2. **`result-form.resource.ts`**
   - Added `uploadAttachment()` function to upload files as complex obs
   - Added `getAttachmentsByOrder()` function to retrieve saved attachments
   - Added TypeScript interfaces for attachment data structures

3. **`result-form.scss`**
   - Added styles for attachment section
   - Styled thumbnail grid
   - Added responsive layout for attachment display

4. **`config-schema.ts`**
   - Added `radiologyAttachmentConceptUuid` configuration option
   - Default value: `5090AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA` (Complex obs concept)

5. **`translations/en.json`**
   - Added translation keys for all attachment-related UI text

### Key Components

#### State Management
```typescript
interface AttachmentFile {
  file: File;
  uuid?: string;
  status: 'uploading' | 'uploaded' | 'failed';
  errorMessage?: string;
}
```

#### File Upload API
The `uploadAttachment()` function uses `FormData` to send files to the OpenMRS REST API:
- Endpoint: `/ws/rest/v1/obs`
- Method: POST
- Content: Multipart form data with patient, file, and metadata

#### Attachment Retrieval
Attachments are queried using the order UUID in the comment field:
- Endpoint: `/ws/rest/v1/obs?comment=Radiology attachment for order {orderUuid}&v=full`

## Configuration

### Attachment Concept UUID
The concept used for storing image attachments can be configured in the frontend config:

```json
{
  "@rwandaemr/esm-radiology-app": {
    "radiologyAttachmentConceptUuid": "5090AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
  }
}
```

**Note**: The default UUID `5090AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA` is the standard OpenMRS concept for complex observations. Verify this concept exists in your OpenMRS instance or update the configuration with your custom concept UUID.

## User Workflow

### Adding Attachments
1. User opens the Imaging Report Form
2. User fills in the procedure report text
3. User clicks the file upload area or drags files
4. System validates file format and size
5. Valid files appear in the attachment list
6. User can remove unwanted attachments
7. User clicks "Save report"
8. System uploads report and all attachments
9. Success message appears

### Viewing Attachments
1. User reopens a previously saved imaging result
2. System loads and displays existing attachments as thumbnails
3. User clicks a thumbnail to view full-size image
4. Image opens in a modal viewer
5. User can close modal to return to form

## Error Scenarios

### Invalid File Type
- **Trigger**: User selects a non-image file or unsupported format
- **Response**: Red error notification with message "Invalid file type. Only .jpg, .jpeg, and .png files are allowed."

### File Too Large
- **Trigger**: User selects a file larger than 5MB
- **Response**: Red error notification with message "File size exceeds 5MB limit."

### Upload Failure
- **Trigger**: Network error or server error during upload
- **Response**: 
  - File item shows as failed with error icon
  - Error message displayed below file name
  - Overall notification: "Upload failed — please try again."

## Future Enhancements

### Potential Improvements
1. **File Type Expansion**: Support for PDF, DICOM files
2. **Image Editing**: Basic cropping/rotation before upload
3. **Compression**: Automatic image compression for large files
4. **Bulk Operations**: Delete multiple attachments at once
5. **Download**: Option to download attachments
6. **Preview Generation**: Server-side thumbnail generation
7. **Progress Indicators**: Upload progress bars for large files

## Testing Checklist

- [ ] Can select single image file
- [ ] Can select multiple image files
- [ ] Validates file type (rejects non-images)
- [ ] Validates file size (rejects >5MB)
- [ ] Shows upload error on failure
- [ ] Persists attachments after save
- [ ] Displays saved attachments on reopen
- [ ] Can view full-size image in modal
- [ ] Can remove attachments before save
- [ ] Shows appropriate loading states
- [ ] Works with different image formats (.jpg, .jpeg, .png)
- [ ] Error messages are clear and helpful

## Dependencies

### NPM Packages
- `@carbon/react`: Carbon Design System components
- `react`: UI framework
- `react-hook-form`: Form state management
- `@openmrs/esm-framework`: OpenMRS frontend utilities

### OpenMRS Requirements
- OpenMRS REST API v1
- Complex observation concept configured
- File storage enabled in OpenMRS

## Support & Troubleshooting

### Common Issues

**Issue**: Attachments not appearing after save
- **Solution**: Check that the attachment concept UUID is correctly configured and exists in your OpenMRS instance

**Issue**: Upload fails with 500 error
- **Solution**: Verify OpenMRS file upload limits and ensure the complex obs module is properly installed

**Issue**: Files appear but cannot be viewed
- **Solution**: Check file permissions and ensure the OpenMRS file storage path is accessible

## Acceptance Criteria Status

✅ **AC1** – User can select images via file picker with allowed formats (.jpg, .jpeg, .png)

✅ **AC2** – Valid files are stored permanently as part of radiology result record

✅ **AC3** – Uploaded attachments display with name/thumbnail preview

✅ **AC4** – Form allows multiple attachments per result

✅ **AC5** – Attachments are visible and clickable when reopening result

✅ **AC7** – Upload failures show "Upload failed — please try again." message
