import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { IncidentService, Incident } from '../../services/incident.service';

/**
 * Incidents component — the full incident management page of the CyberIntel platform.
 *
 * Responsibilities:
 * - Loads all incidents from the Spring Boot API on initialisation
 * - Provides a form to add new incidents and edit existing ones
 * - Handles delete operations with immediate UI feedback
 * - Displays success and error toast notifications for all operations
 * - Uses ChangeDetectorRef to force UI updates after async HTTP responses
 */
@Component({
  selector: 'app-incidents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incidents.html'
})
export class Incidents implements OnInit {

  // ── Data ─────────────────────────────────────────────────────────────────────

  /** Full list of incidents loaded from the backend */
  incidents: Incident[] = [];

  /**
   * Holds the form field values for both adding and editing incidents.
   * Omit<Incident, 'id'> means the id field is excluded — the backend assigns it.
   */
  newIncident: Omit<Incident, 'id'> = { type: '', description: '', status: 'Open' };

  /**
   * Tracks which incident is currently being edited.
   * null means the form is in "Add" mode.
   * A number means the form is in "Edit" mode for that incident ID.
   */
  editingIncidentId: number | null = null;

  // ── UI State ──────────────────────────────────────────────────────────────────

  /** True while the initial incident list is being fetched */
  isLoading: boolean = false;

  /** Holds an error message to display in the error toast */
  errorMessage: string = '';

  /** Holds a success message to display in the success toast (auto-clears after 3s) */
  successMessage: string = '';

  // ── Constructor ───────────────────────────────────────────────────────────────

  constructor(
    private incidentService: IncidentService,
    // ChangeDetectorRef is needed because HTTP responses arrive outside Angular's
    // default change detection cycle — without it, the UI may not update immediately
    private cdr: ChangeDetectorRef
  ) {}

  // ── Lifecycle ─────────────────────────────────────────────────────────────────

  ngOnInit() {
    this.loadIncidents();
  }

  // ── Data Loaders ──────────────────────────────────────────────────────────────

  /**
   * Fetches all incidents from the Spring Boot backend on page load.
   *
   * Uses spread ([...data]) to assign a new array reference rather than
   * mutating the existing one — required for Angular's change detection
   * to recognise that the data has changed and re-render the table.
   */
  loadIncidents() {
    this.isLoading    = true;
    this.errorMessage = '';

    this.incidentService.getAll().subscribe({
      next: (data) => {
        this.incidents = [...data]; // New reference triggers change detection
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to load incidents.';
        this.isLoading    = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ── CRUD Operations ───────────────────────────────────────────────────────────

  /**
   * Sends a POST request to create a new incident.
   *
   * Guards against empty type or description before making the API call.
   * On success, appends the server-returned incident (which includes the
   * backend-generated ID) to the local array using spread to maintain
   * immutability for change detection.
   */
  addIncident() {
    if (!this.newIncident.type || !this.newIncident.description) return;
    this.clearMessages();

    this.incidentService.create(this.newIncident).subscribe({
      next: (created) => {
        // Append the created incident (with its new ID from the backend)
        this.incidents = [...this.incidents, created];
        this.resetForm();
        this.showSuccess('Incident added successfully.');
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to add incident.';
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Populates the form with an existing incident's data for editing.
   * Spread (...incident) creates a shallow copy so the form fields
   * do not directly mutate the item in the incidents array.
   *
   * @param incident the incident record clicked for editing
   */
  editIncident(incident: Incident) {
    this.editingIncidentId = incident.id;
    this.newIncident       = { ...incident }; // Shallow copy prevents direct mutation
    this.clearMessages();
  }

  /**
   * Sends a PUT request to update the incident currently being edited.
   *
   * Uses Array.map() to replace the updated incident in the local array
   * while keeping all other items unchanged. map() returns a new array,
   * satisfying Angular's change detection requirement.
   */
  saveIncident() {
    if (this.editingIncidentId === null) return;
    this.clearMessages();

    const updated: Incident = { id: this.editingIncidentId, ...this.newIncident };

    this.incidentService.update(this.editingIncidentId, updated).subscribe({
      next: (saved) => {
        // Replace only the updated item — all other items remain unchanged
        this.incidents = this.incidents.map(i =>
          i.id === this.editingIncidentId ? saved : i
        );
        this.resetForm();
        this.showSuccess('Incident updated successfully.');
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to update incident.';
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Sends a DELETE request to remove an incident by ID.
   *
   * Uses Array.filter() to remove the deleted incident from the local array.
   * filter() returns a new array, satisfying Angular's change detection.
   * If the deleted incident was being edited, the form is reset to Add mode.
   *
   * @param id the ID of the incident to delete
   */
  deleteIncident(id: number) {
    this.clearMessages();

    this.incidentService.delete(id).subscribe({
      next: () => {
        // Remove the deleted incident from the local array
        this.incidents = this.incidents.filter(i => i.id !== id);

        // If the deleted incident was open in the edit form, reset the form
        if (this.editingIncidentId === id) this.resetForm();

        this.showSuccess('Incident deleted.');
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to delete incident.';
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Cancels the current edit operation and resets the form to Add mode.
   */
  cancelEdit() {
    this.resetForm();
    this.clearMessages();
  }

  // ── Private Helpers ───────────────────────────────────────────────────────────

  /**
   * Resets the form to its default Add state.
   * Clears the editingIncidentId to switch the form back to Add mode.
   */
  private resetForm() {
    this.editingIncidentId = null;
    this.newIncident       = { type: '', description: '', status: 'Open' };
  }

  /** Clears both the error and success toast messages. */
  private clearMessages() {
    this.errorMessage   = '';
    this.successMessage = '';
  }

  /**
   * Displays a success toast message that automatically disappears after 3 seconds.
   * detectChanges() is called inside the timeout to ensure the UI updates
   * when the message is cleared outside Angular's change detection cycle.
   *
   * @param message the success message to display
   */
  private showSuccess(message: string) {
    this.successMessage = message;
    setTimeout(() => {
      this.successMessage = '';
      this.cdr.detectChanges(); // Force update when timeout fires outside Angular zone
    }, 3000);
  }
}