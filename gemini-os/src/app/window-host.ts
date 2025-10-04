import { Directive, ViewContainerRef } from '@angular/core';

@Directive({
  selector: '[appWindowHost]',
})
export class WindowHost {
  constructor(public viewContainerRef: ViewContainerRef) { }
}
