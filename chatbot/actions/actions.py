import mysql.connector
from rasa_sdk import Action, Tracker
from rasa_sdk.executor import CollectingDispatcher
from typing import Any, Text, Dict, List

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'testpro'
}
def get_db():
    """Get a fresh database connection."""
    return mysql.connector.connect(**DB_CONFIG)

class ActionGetTestStats(Action):
    def name(self) -> Text:
        return "action_get_test_stats"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        username = tracker.sender_id
        suite_name = next(tracker.get_latest_entity_values('suite_name'), None)
        status_filter = next(tracker.get_latest_entity_values('status'), None)
        db = get_db()
        cursor = db.cursor(dictionary=True)

        try:
            if suite_name:
                cursor.execute("""
                    SELECT COUNT(t.id) AS total,
                           SUM(t.status='passed') AS passed,
                           SUM(t.status='failed') AS failed,
                           SUM(t.status='pending') AS pending
                    FROM test_cases t
                    JOIN suites s ON s.id = t.suite_id
                    JOIN project_invites pi ON pi.project_id = s.project_id
                    WHERE s.name LIKE %s AND pi.username = %s AND pi.status = 'accepted'
                """, (f'%{suite_name}%', username))
            else:
                cursor.execute("""
                    SELECT COUNT(t.id) AS total,
                           SUM(t.status='passed') AS passed,
                           SUM(t.status='failed') AS failed,
                           SUM(t.status='pending') AS pending
                    FROM test_cases t
                    JOIN suites s ON s.id = t.suite_id
                    JOIN project_invites pi ON pi.project_id = s.project_id
                    WHERE pi.username = %s AND pi.status = 'accepted'
                """, (username,))

            stats = cursor.fetchone()
            context = f' in "{suite_name}"' if suite_name else ''
            if status_filter:
                count = stats.get(status_filter) or 0
                reply = f"There are {count} {status_filter} test(s){context} out of {stats['total'] or 0} total."
            else:
                reply = (
                    f"Test summary{context}:\n"
                    f"\U00002705 Passed: {stats['passed'] or 0}\n"
                    f"\U0000274C Failed: {stats['failed'] or 0}\n"
                    f"\U000023F3 Pending: {stats['pending'] or 0}\n"
                    f"\U0001F4CA Total: {stats['total'] or 0}"
                )
        except Exception as e:
            reply = f"Sorry, I couldn't fetch test data. ({str(e)})"
        finally:
            cursor.close()
            db.close()

        dispatcher.utter_message(text=reply)
        return []

class ActionGetProjectStatus(Action):
    def name(self) -> Text:
        return "action_get_project_status"

    def run(self, dispatcher, tracker, domain):
        username = tracker.sender_id
        project_name = next(tracker.get_latest_entity_values('project_name'), None)

        db = get_db()
        cursor = db.cursor(dictionary=True)

        try:
            if project_name:
                cursor.execute("""
                    SELECT p.name, p.due_date,
                           COUNT(DISTINCT s.id) AS suites,
                           COUNT(t.id) AS total,
                           SUM(t.status='passed') AS passed,
                           SUM(t.status='failed') AS failed
                    FROM projects p
                    JOIN project_invites pi ON pi.project_id = p.id
                    LEFT JOIN suites s ON s.project_id = p.id
                    LEFT JOIN test_cases t ON t.suite_id = s.id
                    WHERE p.name LIKE %s AND pi.username = %s AND pi.status = 'accepted'
                    GROUP BY p.id, p.name, p.due_date
                """, (f'%{project_name}%', username))
            else:
                cursor.execute("""
                    SELECT p.name, p.due_date,
                           COUNT(DISTINCT s.id) AS suites,
                           COUNT(t.id) AS total,
                           SUM(t.status='passed') AS passed,
                           SUM(t.status='failed') AS failed
                    FROM projects p
                    JOIN project_invites pi ON pi.project_id = p.id
                    LEFT JOIN suites s ON s.project_id = p.id
                    LEFT JOIN test_cases t ON t.suite_id = s.id
                    WHERE pi.username = %s AND pi.status = 'accepted'
                    GROUP BY p.id, p.name, p.due_date
                    ORDER BY p.due_date ASC
                """, (username,))

            rows = cursor.fetchall()
            if not rows:
                reply = f'No project found matching "{project_name}".' if project_name else 'No projects found.'
            else:
                parts = []
                for r in rows:
                    due = r['due_date'].strftime('%d/%m/%Y') if r['due_date'] else 'No due date'
                    pct = round((r['passed'] or 0) / r['total'] * 100) if r['total'] else 0
                    parts.append(f"\U0001F5C2 {r['name']} ({due})\n   {r['suites']} suites \u00b7 {r['total']} tests \u00b7 {pct}% passed")
                reply = '\n\n'.join(parts)
        except Exception as e:
            reply = f"Sorry, I couldn't fetch project data. ({str(e)})"
        finally:
            cursor.close()
            db.close()

        dispatcher.utter_message(text=reply)
        return []

class ActionGetTicketSummary(Action):
    def name(self) -> Text:
        return "action_get_ticket_summary"

    def run(self, dispatcher, tracker, domain):
        severity = next(tracker.get_latest_entity_values('severity'), None)
        status_filter = next(tracker.get_latest_entity_values('status'), None)

        db = get_db()
        cursor = db.cursor(dictionary=True)

        try:
            conditions = []
            params = []
            if severity:
                conditions.append('severity = %s')
                params.append(severity)
            if status_filter:
                conditions.append('status = %s')
                params.append(status_filter.replace(' ', '_'))

            where = 'WHERE ' + ' AND '.join(conditions) if conditions else ''

            cursor.execute(f"SELECT COUNT(*) AS total FROM tickets {where}", params)
            count_row = cursor.fetchone()

            cursor.execute(f"SELECT status, COUNT(*) AS count FROM tickets {where} GROUP BY status", params)
            breakdown = cursor.fetchall()

            label = ' '.join(filter(None, [severity, status_filter])) or 'all'
            lines = [f"  • {r['status'].replace('_', ' ')}: {r['count']}" for r in breakdown]
            reply = f"{count_row['total']} {label} ticket(s):\n" + '\n'.join(lines)
        except Exception as e:
            reply = f"Sorry, I couldn't fetch ticket data. ({str(e)})"
        finally:
            cursor.close()
            db.close()

        dispatcher.utter_message(text=reply)
        return []

class ActionGetMyAssignments(Action):

    def name(self) -> Text:
        return "action_get_my_assignments"

    def run(self, dispatcher, tracker, domain):
        username = tracker.sender_id

        db = get_db()
        cursor = db.cursor(dictionary=True)

        try:
            cursor.execute("""
                SELECT s.name,
                       COUNT(t.id) AS total,
                       SUM(t.status='passed') AS passed,
                       SUM(t.status='failed') AS failed,
                       SUM(t.status='pending') AS pending
                FROM suite_assignments sa
                JOIN suites s ON s.id = sa.suite_id
                LEFT JOIN test_cases t ON t.suite_id = s.id
                WHERE sa.username = %s
                GROUP BY s.id, s.name
            """, (username,))

            rows = cursor.fetchall()
            if not rows:
                reply = "You're not currently assigned to any suites."
            else:
                lines = [
                    f"\U0001F4C1 {r['name']}: \U00002705{r['passed'] or 0} passed · \U0000274C{r['failed'] or 0} failed · \U000023F3{r['pending'] or 0} pending"
                    for r in rows
                ]
                reply = f"You are assigned to {len(rows)} suite(s):\n" + '\n'.join(lines)
        except Exception as e:
            reply = f"Sorry, I couldn't fetch your assignments. ({str(e)})"
        finally:
            cursor.close()
            db.close()

        dispatcher.utter_message(text=reply)
        return []

class ActionGetRecentFailures(Action):

    def name(self) -> Text:
        return "action_get_recent_failures"

    def run(self, dispatcher, tracker, domain):
        username = tracker.sender_id

        db = get_db()
        cursor = db.cursor(dictionary=True)

        try:
            cursor.execute("""
                SELECT t.title, s.name AS suite
                FROM test_cases t
                JOIN suites s ON s.id = t.suite_id
                JOIN project_invites pi ON pi.project_id = s.project_id
                WHERE t.status = 'failed' AND pi.username = %s AND pi.status = 'accepted'
                ORDER BY t.updated_at DESC LIMIT 5
            """, (username,))

            rows = cursor.fetchall()
            if not rows:
                reply = "No recent failures found!"
            else:
                lines = [f"• [{r['suite']}] {r['title']}" for r in rows]
                reply = f"\U0000274C {len(rows)} recent failure(s):\n" + '\n'.join(lines)
        except Exception as e:
            reply = f"Sorry, I couldn't fetch failure data. ({str(e)})"
        finally:
            cursor.close()
            db.close()

        dispatcher.utter_message(text=reply)
        return []

class ActionGetSuiteAssignees(Action):
    def name(self) -> Text:
        return "action_get_suite_assignees"

    def run(self, dispatcher, tracker, domain):
        from rasa_sdk.events import SlotSet
        suite_name = tracker.get_slot('requested_suite')
        if not suite_name:
            dispatcher.utter_message(text="Please specify a suite to see its assignees.")
            return [SlotSet("requested_suite", None)]
            
        db = get_db()
        cursor = db.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT sa.username
                FROM suite_assignments sa
                JOIN suites s ON s.id = sa.suite_id
                WHERE s.name LIKE %s
            """, (f'%{suite_name}%',))
            rows = cursor.fetchall()
            if not rows:
                reply = f"No one is assigned to the '{suite_name}' suite, or the suite doesn't exist."
            else:
                users = [r['username'] for r in rows]
                reply = f"The following people are assigned to the '{suite_name}' suite: {', '.join(users)}"
        except Exception as e:
            reply = f"Sorry, I couldn't fetch the assignees. ({str(e)})"
        finally:
            cursor.close()
            db.close()
            
        dispatcher.utter_message(text=reply)
        return [SlotSet("requested_suite", None)]

class ActionGetProjectMembers(Action):
    def name(self) -> Text:
        return "action_get_project_members"

    def run(self, dispatcher, tracker, domain):
        from rasa_sdk.events import SlotSet
        project_name = tracker.get_slot('requested_project')
        if not project_name:
            dispatcher.utter_message(text="Please specify a project to see its members.")
            return [SlotSet("requested_project", None)]
            
        db = get_db()
        cursor = db.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT pi.username, pi.role
                FROM project_invites pi
                JOIN projects p ON p.id = pi.project_id
                WHERE p.name LIKE %s AND pi.status = 'accepted'
            """, (f'%{project_name}%',))
            rows = cursor.fetchall()
            if not rows:
                reply = f"No accepted members found for the '{project_name}' project."
            else:
                users = [f"{r['username']} ({r['role']})" for r in rows]
                reply = f"The '{project_name}' project team includes:\n• " + '\n• '.join(users)
        except Exception as e:
            reply = f"Sorry, I couldn't fetch project members. ({str(e)})"
        finally:
            cursor.close()
            db.close()
            
        dispatcher.utter_message(text=reply)
        return [SlotSet("requested_project", None)]

class ActionGetRecentActivity(Action):
    def name(self) -> Text:
        return "action_get_recent_activity"

    def run(self, dispatcher, tracker, domain):
        username = tracker.sender_id
        timeframe = next(tracker.get_latest_entity_values('timeframe'), 'today').lower()
        
        # 'today' vs 'yesterday'
        date_expr = "CURDATE()"
        if timeframe == 'yesterday':
            date_expr = "DATE_SUB(CURDATE(), INTERVAL 1 DAY)"
            
        db = get_db()
        cursor = db.cursor(dictionary=True)
        try:
            cursor.execute(f"""
                SELECT COUNT(t.id) as total,
                       SUM(t.status='passed') as passed,
                       SUM(t.status='failed') as failed
                FROM test_cases t
                JOIN suites s ON s.id = t.suite_id
                JOIN project_invites pi ON pi.project_id = s.project_id
                WHERE DATE(t.updated_at) = {date_expr} AND pi.username = %s AND pi.status = 'accepted'
            """, (username,))
            row = cursor.fetchone()
            total = int(row['total'] or 0)
            passed = int(row['passed'] or 0)
            failed = int(row['failed'] or 0)
            
            reply = f"For {timeframe}, your team ran {total} tests: {passed} passed, {failed} failed."
        except Exception as e:
            reply = f"Sorry, I couldn't fetch recent activity. ({str(e)})"
        finally:
            cursor.close()
            db.close()
            
        dispatcher.utter_message(text=reply)
        return []

class ActionGetSpecificSuiteSummary(Action):
    def name(self) -> Text:
        return "action_get_specific_suite_summary"

    def run(self, dispatcher, tracker, domain):
        username = tracker.sender_id
        from rasa_sdk.events import SlotSet
        suite_name = tracker.get_slot('requested_suite')
        if not suite_name:
            dispatcher.utter_message(text="Please specify which suite you'd like a summary for.")
            return [SlotSet("requested_suite", None)]

        db = get_db()
        cursor = db.cursor(dictionary=True)
        try:
            cursor.execute("""
                SELECT s.name, COUNT(t.id) AS total,
                       SUM(t.status='passed') AS passed,
                       SUM(t.status='failed') AS failed,
                       SUM(t.status='pending') AS pending
                FROM suites s
                JOIN project_invites pi ON pi.project_id = s.project_id
                LEFT JOIN test_cases t ON t.suite_id = s.id
                WHERE s.name LIKE %s AND pi.username = %s AND pi.status = 'accepted'
                GROUP BY s.id, s.name
            """, (f'%{suite_name}%', username))
            rows = cursor.fetchall()
            if not rows:
                reply = f"No suite found matching '{suite_name}'."
            else:
                r = rows[0]
                total = r['total'] or 0
                passed = r['passed'] or 0
                pct = round(passed / total * 100) if total else 0
                reply = (
                    f"\U0001F4C1 Suite: {r['name']}\n"
                    f"\U00002705 Passed: {passed}\n"
                    f"\U0000274C Failed: {r['failed'] or 0}\n"
                    f"\U000023F3 Pending: {r['pending'] or 0}\n"
                    f"\U0001F4CA Total: {total}\n"
                    f"\U0001F4C8 Progress: {pct}% complete"
                )
        except Exception as e:
            reply = f"Sorry, I couldn't fetch the suite summary. ({str(e)})"
        finally:
            cursor.close()
            db.close()

        dispatcher.utter_message(text=reply)
        return [SlotSet("requested_suite", None)]

class ActionCustomFallback(Action):

    def name(self) -> Text:
        return "action_custom_fallback"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        # List of all form-result actions — if one of these just ran, stay silent
        form_result_actions = [
            "action_get_specific_suite_summary",
            "action_get_suite_assignees",
            "action_get_project_members",
            "action_get_test_stats",
            "action_get_project_status",
            "action_get_ticket_summary",
            "action_get_my_assignments",
            "action_get_recent_failures",
            "action_get_recent_activity",
        ]

        latest_user_index = max(
            (i for i, e in enumerate(tracker.events) if e.get("event") == "user"),
            default=-1
        )
        actions_after_latest_user = [
            e.get("name") for e in tracker.events[latest_user_index + 1:]
            if e.get("event") == "action" and e.get("name") != "action_custom_fallback"
        ]

        if any(action in form_result_actions for action in actions_after_latest_user):
            # A real answer was given in this same user turn, so stay silent.
            return []

        dispatcher.utter_message(text="Sorry, I didn't understand that. I can only help with TestPro-related questions!")
        return []
