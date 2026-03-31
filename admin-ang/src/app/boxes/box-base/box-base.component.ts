import { Component, Input } from '@angular/core';
import {CommonModule} from "@angular/common";

@Component({
  selector: 'app-box-base',
  templateUrl: './box-base.component.html',
  styleUrls: ['./box-base.component.css'],
  imports: [ CommonModule ]
})

export class BoxBaseComponent {
  @Input() width: string = '200px';
  @Input() height: string = '150px';
  @Input() backgroundColor: string = '#f3f4f6';
  @Input() borderRadius: string = '12px';
}
