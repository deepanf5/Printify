import { RouterOutlet } from '@angular/router';
import { Component } from '@angular/core';
import { Header } from '../header/header';
import { SideBar } from '../side-bar/side-bar';
import { Footer } from '../footer/footer';

@Component({
  imports: [Header, SideBar, Footer, RouterOutlet],
  selector: 'app-layout',
  styleUrl: './layout.css',
  templateUrl: './layout.html',
})
export class Layout {}
