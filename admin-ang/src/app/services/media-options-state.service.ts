import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface MediaOptions {
  mediaTypes: string[];
  startDate: string;
  endDate: string;
  timeZone: string;
}

@Injectable({
  providedIn: 'root'
})
export class MediaOptionsStateService {
  private optionsDirtySubject = new BehaviorSubject<boolean>(false);
  private mediaOptionsSubject = new BehaviorSubject<MediaOptions | null>(this.loadOptionsFromStorage());

  optionsDirty$ = this.optionsDirtySubject.asObservable();
  mediaOptions$ = this.mediaOptionsSubject.asObservable();

  markDirty(): void {
    if (!this.optionsDirtySubject.value) {
      this.optionsDirtySubject.next(true);
    }
  }

  clearDirty(): void {
    if (this.optionsDirtySubject.value) {
      this.optionsDirtySubject.next(false);
    }
  }

  setSavedOptions(options: MediaOptions): void {
    this.mediaOptionsSubject.next(options);
    this.clearDirty();
  }

  refreshFromStorage(): void {
    this.mediaOptionsSubject.next(this.loadOptionsFromStorage());
  }

  private loadOptionsFromStorage(): MediaOptions | null {
    const saved = localStorage.getItem('mediaOptions');
    if (!saved) {
      return null;
    }

    try {
      return JSON.parse(saved) as MediaOptions;
    } catch {
      return null;
    }
  }
}
