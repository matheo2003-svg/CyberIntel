import { Component, AfterViewInit, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart } from 'chart.js/auto';
import { IncidentService, Incident } from '../../services/incident.service';
import { AiService } from '../../services/ai.service';

/**
 * Dashboard component — the main overview page of the CyberIntel platform.
 *
 * Responsibilities:
 * - Fetches all incidents from the Spring Boot API and computes summary statistics
 * - Renders a pie chart (status distribution) and bar chart (incident types) using Chart.js
 * - Fetches AI-generated threat predictions from the Python PyTorch microservice
 * - Handles loading states and error conditions for both data sources independently
 *
 * Implements OnInit to trigger data loading and AfterViewInit as a lifecycle
 * marker (charts are built programmatically after data arrives, not on view init).
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html'
})
export class Dashboard implements OnInit, AfterViewInit {

  // ── Data ────────────────────────────────────────────────────────────────────

  /** Full list of incidents fetched from the backend */
  incidents: Incident[] = [];

  /** AI prediction results returned by the Python Flask microservice */
  predictions: any[] = [];

  // ── UI State ─────────────────────────────────────────────────────────────────

  /** True while incident data is being fetched from the backend */
  isLoading  = true;

  /** Set to true once incident data has successfully loaded */
  dataLoaded = false;

  /** True while AI predictions are being fetched from the Python service */
  aiLoading  = false;

  /** Holds an error message if the AI service call fails */
  aiError    = '';

  // ── Chart Instances ──────────────────────────────────────────────────────────

  /**
   * References to the Chart.js instances are stored so they can be destroyed
   * before rebuilding. Without destroying them first, Chart.js throws a
   * "Canvas already in use" error on subsequent data loads.
   */
  private statusChart: Chart | null = null;
  private typeChart:   Chart | null = null;

  // ── Computed Statistics ──────────────────────────────────────────────────────

  /** Total number of incidents in the database */
  get totalIncidents()    { return this.incidents.length; }

  /** Count of incidents with status 'Open' */
  get openIncidents()     { return this.incidents.filter(i => i.status === 'Open').length; }

  /** Count of incidents with status 'Resolved' */
  get resolvedIncidents() { return this.incidents.filter(i => i.status === 'Resolved').length; }

  /** Count of incidents with status 'Pending' */
  get pendingIncidents()  { return this.incidents.filter(i => i.status === 'Pending').length; }

  /**
   * Computes a frequency map of incident types for the bar chart.
   * e.g. { Phishing: 3, Malware: 2, DDoS: 1 }
   */
  get typeCounts() {
    const counts: { [key: string]: number } = {};
    this.incidents.forEach(i => counts[i.type] = (counts[i.type] || 0) + 1);
    return counts;
  }

  // ── Constructor ──────────────────────────────────────────────────────────────

  constructor(
    private incidentService: IncidentService, // Calls Spring Boot /incidents endpoint
    private aiService: AiService,             // Calls Python Flask /predict endpoint
    private cdr: ChangeDetectorRef            // Forces Angular to re-render after async updates
  ) {}

  // ── Lifecycle Hooks ──────────────────────────────────────────────────────────

  ngOnInit() {
    // Kick off both data loads in parallel on component initialisation
    this.loadDashboardData();
    this.loadPredictions();
  }

  ngAfterViewInit() {
    // Charts cannot be built here because data has not arrived yet.
    // buildCharts() is called inside loadDashboardData() after the HTTP response.
  }

  // ── Data Loaders ─────────────────────────────────────────────────────────────

  /**
   * Fetches all incidents from the Spring Boot backend.
   *
   * On success:
   * - Stores the data using spread ([...data]) to create a new array reference,
   *   which is required for Angular's change detection to recognise the update
   * - Calls buildCharts() to render the visualisations with the loaded data
   * - Calls detectChanges() to force the view to update immediately
   */
  loadDashboardData() {
    this.isLoading = true;

    this.incidentService.getAll().subscribe({
      next: (data) => {
        this.incidents  = [...data]; // Spread creates new reference for change detection
        this.isLoading  = false;
        this.dataLoaded = true;
        this.cdr.detectChanges();
        this.buildCharts(); // Build charts only after data is available
      },
      error: () => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Fetches AI threat predictions from the Python PyTorch microservice.
   *
   * This call is independent of loadDashboardData() — both run in parallel.
   * If the Python service is unavailable (e.g. not running), the error is
   * caught gracefully and an error message is shown in the UI without
   * affecting the rest of the dashboard.
   */
  loadPredictions() {
    this.aiLoading = true;
    this.aiError   = '';

    this.aiService.getPredictions().subscribe({
      next: (data) => {
        this.predictions = data.predictions;
        this.aiLoading   = false;
        this.cdr.detectChanges();
      },
      error: () => {
        // AI service may be offline — fail gracefully without breaking the dashboard
        this.aiError   = 'AI predictions unavailable.';
        this.aiLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ── Chart Builder ────────────────────────────────────────────────────────────

  /**
   * Builds both Chart.js charts using the loaded incident data.
   *
   * Must destroy existing chart instances before creating new ones.
   * Chart.js registers each chart against its canvas element — if a chart
   * already exists on a canvas and you try to create a new one, it throws:
   * "Canvas is already in use. Chart with ID X must be destroyed first."
   *
   * Chart colours match the dark theme of the application.
   */
  buildCharts() {
    // Destroy previous instances to prevent canvas reuse errors on data refresh
    this.statusChart?.destroy();
    this.typeChart?.destroy();
    this.statusChart = null;
    this.typeChart   = null;

    // ── Pie Chart: Status Distribution ──────────────────────────────────────
    // Shows the proportion of Open, Resolved, and Pending incidents
    this.statusChart = new Chart('statusChart', {
      type: 'pie',
      data: {
        labels: ['Open', 'Resolved', 'Pending'],
        datasets: [{
          data: [this.openIncidents, this.resolvedIncidents, this.pendingIncidents],
          backgroundColor: [
            'rgba(234,179,8,0.8)',   // Yellow — Open
            'rgba(34,197,94,0.8)',   // Green  — Resolved
            'rgba(249,115,22,0.8)'   // Orange — Pending
          ],
          borderColor: 'rgba(15,15,19,0.5)', // Matches page background colour
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: {
              color: 'rgba(255,255,255,0.6)', // Light text for dark background
              font: { size: 12 }
            }
          }
        }
      }
    });

    // ── Bar Chart: Incident Types ────────────────────────────────────────────
    // Shows how many incidents exist per type (Phishing, Malware, DDoS, etc.)
    // Labels and data are derived dynamically from the typeCounts getter
    this.typeChart = new Chart('typeChart', {
      type: 'bar',
      data: {
        labels: Object.keys(this.typeCounts),   // Type names as x-axis labels
        datasets: [{
          label: 'Count',
          data: Object.values(this.typeCounts), // Frequency counts as bar heights
          backgroundColor: 'rgba(127,119,221,0.7)', // Purple — matches brand colour
          borderColor: 'rgba(127,119,221,1)',
          borderWidth: 1,
          borderRadius: 6 // Rounded bar tops for modern appearance
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false } // Legend hidden — axis labels are self-explanatory
        },
        scales: {
          x: {
            ticks: { color: 'rgba(255,255,255,0.5)' },
            grid:  { color: 'rgba(255,255,255,0.05)' } // Subtle grid lines for dark theme
          },
          y: {
            ticks: {
              color: 'rgba(255,255,255,0.5)',
              stepSize: 1 // Force integer steps — incident counts are whole numbers
            },
            grid: { color: 'rgba(255,255,255,0.05)' }
          }
        }
      }
    });
  }
}