import Foundation

#if canImport(Supabase)
import Supabase
#endif

/// How a copy ended, for CopyToKidsSheet.
enum CopyOutcome: Equatable {
    case done(String)
    /// The free plan's chore limit; the sheet offers Premium.
    case limit(String)
    case failed(String)
}

/// Copying chores and routines to other kids. Chores are inserted directly
/// (one statement, so the free-plan trigger rejects all or nothing); routines
/// go through the web API, which also duplicates step pictures.
extension SupabaseManager {
    func copyChores(_ templates: [CopyToKids.ChoreTemplate], to childIds: [UUID]) async -> CopyOutcome {
        #if canImport(Supabase)
        guard let client = client else { return .failed(String(localized: "Couldn't reach ChoreStar. Check your connection and try again.")) }

        let (existing, active, limit) = await MainActor.run {
            (chores.map { (childId: $0.childId, name: $0.name) }, chores.count, choreLimit)
        }
        let plan = CopyToKids.planChores(templates, to: childIds, existing: existing)
        let summary = CopyToKids.summary(
            added: plan.rows.count, skipped: plan.skipped, kidsReached: plan.kidsReached, choreCount: templates.count
        )
        guard !plan.rows.isEmpty else { return .done(summary) }

        if let room = CopyToKids.roomLeft(activeChores: active, limit: limit), plan.rows.count > room {
            return .limit(String(localized: "That would add \(plan.rows.count) chores, past the free plan's \(limit)."))
        }

        struct Row: Encodable {
            let name: String
            let child_id: String
            let reward_cents: Int
            let category: String?
            let icon: String?
            let color: String?
            let notes: String?
            let days_of_week: [Int]
            let requires_photo: Bool
        }
        let rows = plan.rows.map { planned in
            Row(
                name: planned.template.name,
                child_id: planned.childId.uuidString.lowercased(),
                reward_cents: planned.template.rewardCents,
                category: planned.template.category.map { ChoreCategory.normalize($0).rawValue },
                icon: planned.template.icon ?? "📝",
                color: planned.template.color,
                notes: planned.template.notes,
                days_of_week: ChoreSchedule.normalized(planned.template.daysOfWeek),
                requires_photo: planned.template.requiresPhoto
            )
        }
        do {
            try await client.from("chores").insert(rows).execute()
        } catch {
            // The database trigger (migration 024) is the last word on the cap.
            if "\(error)".contains("free_limit_chores") {
                return .limit(String(localized: "That would add \(rows.count) chores, past the free plan's \(limit)."))
            }
            return .failed(String(localized: "Couldn't copy the chores. Please try again."))
        }
        await loadRemoteData()
        return .done(summary)
        #else
        return .failed("")
        #endif
    }

    func copyRoutine(_ routine: Routine, to childIds: [UUID]) async -> CopyOutcome {
        let body: [String: Any] = ["childIds": childIds.map { $0.uuidString.lowercased() }]
        guard let (data, status) = await parentAPI("/api/routines/\(routine.id.uuidString.lowercased())/copy", method: "POST", json: body) else {
            return .failed(String(localized: "Couldn't reach ChoreStar. Check your connection and try again."))
        }
        guard status == 201 else {
            return .failed(apiMessage(data, fallback: String(localized: "Couldn't copy the routine. Please try again.")))
        }
        struct Answer: Decodable { let kidNames: [String]?; let skippedNames: [String]?; let photosDropped: Int? }
        let answer = try? JSONDecoder().decode(Answer.self, from: data)
        await loadRoutines()
        return .done(CopyToKids.routineSummary(
            routineName: routine.name,
            copiedTo: answer?.kidNames ?? [],
            skipped: answer?.skippedNames ?? [],
            photosDropped: answer?.photosDropped ?? 0
        ))
    }
}
