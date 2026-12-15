import SwiftUI

struct RoutinesListView: View {
    @EnvironmentObject var manager: SupabaseManager
    @State private var showingBuilder = false
    @State private var showingStarters = false
    @State private var editingRoutine: Routine?
    @State private var copyingRoutine: Routine?
    @State private var filterType: RoutineFilterType = .all
    
    enum RoutineFilterType: String, CaseIterable {
        case all = "All"
        case morning = "Morning"
        case bedtime = "Bedtime"
        case afterschool = "After School"
        case custom = "Custom"
        
        var routineType: String? {
            switch self {
            case .all: return nil
            case .morning: return "morning"
            case .bedtime: return "bedtime"
            case .afterschool: return "afterschool"
            case .custom: return "custom"
            }
        }
    }
    
    private var filteredRoutines: [Routine] {
        if let type = filterType.routineType {
            return manager.routines.filter { $0.type == type }
        }
        return manager.routines
    }
    
    private var groupedRoutines: [(child: Child, routines: [Routine])] {
        let grouped = Dictionary(grouping: filteredRoutines, by: { $0.childId })
        return manager.children.compactMap { child in
            guard let routines = grouped[child.id], !routines.isEmpty else { return nil }
            return (child: child, routines: routines)
        }
    }
    
    var body: some View {
        VStack(spacing: 0) {
            // Filter tabs
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(RoutineFilterType.allCases, id: \.self) { type in
                        Button(action: {
                            withAnimation(.spring(response: 0.3, dampingFraction: 0.7)) {
                                filterType = type
                            }
                        }) {
                            Text(type.rawValue)
                                .font(.subheadline)
                                .fontWeight(.semibold)
                                .foregroundColor(filterType == type ? .white : .choreStarTextSecondary)
                                .padding(.horizontal, 16)
                                .padding(.vertical, 8)
                                .background(
                                    RoundedRectangle(cornerRadius: 10)
                                        .fill(filterType == type ? Color.choreStarFill : Color.clear)
                                )
                        }
                        .buttonStyle(PlainButtonStyle())
                    }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 12)
            }
            
            if groupedRoutines.isEmpty {
                emptyState
            } else {
                ScrollView {
                    VStack(spacing: 24) {
                        ForEach(groupedRoutines, id: \.child.id) { group in
                            VStack(alignment: .leading, spacing: 12) {
                                HStack {
                                    Circle()
                                        .fill(
                                            LinearGradient(
                                                colors: [Color.fromString(group.child.avatarColor), Color.fromString(group.child.avatarColor).opacity(0.7)],
                                                startPoint: .topLeading,
                                                endPoint: .bottomTrailing
                                            )
                                        )
                                        .frame(width: 28, height: 28)
                                        .overlay(
                                            Text(group.child.initials)
                                                .font(.caption2)
                                                .fontWeight(.bold)
                                                .foregroundColor(.white)
                                        )
                                    
                                    Text(group.child.name)
                                        .font(.headline)
                                        .fontWeight(.bold)
                                        .foregroundColor(.choreStarTextPrimary)
                                    
                                    Spacer()
                                    
                                    Text("\(group.routines.count)")
                                        .font(.caption)
                                        .fontWeight(.bold)
                                        .foregroundColor(.choreStarPrimary)
                                        .padding(.horizontal, 8)
                                        .padding(.vertical, 4)
                                        .background(Color.choreStarPrimary.opacity(0.1))
                                        .cornerRadius(8)
                                }
                                .padding(.horizontal, 20)
                                
                                LazyVGrid(
                                    columns: [GridItem(.adaptive(minimum: 330, maximum: 560), spacing: 16, alignment: .top)],
                                    alignment: .center,
                                    spacing: 16
                                ) {
                                    ForEach(group.routines) { routine in
                                        RoutineCardView(routine: routine, child: group.child) {
                                            editingRoutine = routine
                                        }
                                        .contextMenu {
                                            Button {
                                                editingRoutine = routine
                                            } label: {
                                                Label("Edit", systemImage: "pencil")
                                            }

                                            if manager.children.count > 1 {
                                                Button {
                                                    copyingRoutine = routine
                                                } label: {
                                                    Label("Copy to other kids", systemImage: "doc.on.doc")
                                                }
                                            }

                                            Button(role: .destructive) {
                                                Task {
                                                    try? await manager.deleteRoutine(routineId: routine.id)
                                                }
                                            } label: {
                                                Label("Delete", systemImage: "trash")
                                            }
                                        }
                                    }
                                }
                                .padding(.horizontal, 20)
                            }
                        }
                        
                        Spacer(minLength: 80)
                    }
                    .padding(.top, 8)
                }
            }
        }
        .overlay(alignment: .bottomTrailing) {
            Menu {
                Button {
                    showingBuilder = true
                } label: {
                    Label("Build Your Own", systemImage: "square.and.pencil")
                }
                Button {
                    showingStarters = true
                } label: {
                    Label("Starter Routines", systemImage: "sparkles")
                }
            } label: {
                Image(systemName: "plus")
                    .font(.title2)
                    .fontWeight(.bold)
                    .foregroundColor(.white)
                    .frame(width: 56, height: 56)
                    .background(Color.choreStarFill)
                    .clipShape(Circle())
                    .shadow(color: .black.opacity(0.08), radius: 6, x: 0, y: 2)
            }
            .padding(.trailing, 20)
            .padding(.bottom, 20)
        }
        .sheet(isPresented: $showingBuilder) {
            RoutineBuilderView()
        }
        .sheet(isPresented: $showingStarters) {
            StarterRoutinesView()
        }
        .sheet(item: $editingRoutine) { routine in
            RoutineBuilderView(existingRoutine: routine)
        }
        .sheet(item: $copyingRoutine) { routine in
            CopyRoutineSheet(routine: routine)
        }
    }
    
    private var emptyState: some View {
        VStack(spacing: 20) {
            Spacer()
            
            Image(systemName: "repeat.circle.fill")
                .font(.system(size: 60))
                .foregroundColor(.choreStarTextSecondary)

            Text("No routines yet")
                .font(.title2)
                .fontWeight(.bold)
                .foregroundColor(.choreStarTextPrimary)

            Text("Create a morning or bedtime routine\nthat your kids can run on their own.")
                .font(.subheadline)
                .foregroundColor(.choreStarTextSecondary)
                .multilineTextAlignment(.center)

            Button(action: { showingStarters = true }) {
                HStack {
                    Image(systemName: "sparkles")
                    Text("Try a Starter Routine")
                }
                .font(.headline)
                .foregroundColor(.white)
                .padding(.horizontal, 24)
                .padding(.vertical, 14)
                .background(Color.choreStarFill)
                .cornerRadius(14)
            }
            .padding(.top, 8)

            Button(action: { showingBuilder = true }) {
                HStack {
                    Image(systemName: "plus.circle.fill")
                    Text("Build Your Own")
                }
                .font(.subheadline)
                .fontWeight(.semibold)
                .foregroundColor(.choreStarLink)
            }

            Spacer()
        }
        .padding(40)
    }
}

#Preview {
    NavigationStack {
        RoutinesListView()
            .environmentObject(SupabaseManager.shared)
    }
}
