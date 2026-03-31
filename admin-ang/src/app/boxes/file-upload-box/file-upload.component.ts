import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from "@angular/common";
import { BoxBaseComponent } from "../box-base/box-base.component";
import { FileUploadService } from "../../services/file-upload.service";

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.css'],
  imports: [CommonModule]
})
export class FileUploadComponent extends BoxBaseComponent { 
  selectedFile: File | null = null;
  message: string = '';

  constructor(private http: HttpClient, private uploadService: FileUploadService) { super(); }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];

      // Escape curly braces to avoid ICU issues
      this.selectedFile = new File(
        [this.selectedFile],
        this.selectedFile.name.replace(/{/g, '[').replace(/}/g, ']'),
        { type: this.selectedFile.type }
      );

      this.message = `File "${this.selectedFile.name}" chosen successfully!`;
    }
  }

  onUpload(): void {
    if(!this.selectedFile){
      this.message = `No file selected. Please try again.`;
      return;
    }
    this.uploadService.postConfigAndCheckSuccess(this.selectedFile).subscribe(success => {
      if(success) {
        this.message = `File "${this.selectedFile?.name}" uploaded successfully.`;
      } else {
        this.message = 'File upload has failed. Please try again.';
      }
    })
  }
}
