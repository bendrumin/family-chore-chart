package com.chorestar.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.selection.toggleable
import com.chorestar.app.R
import com.chorestar.app.data.CopyToKids
import com.chorestar.app.data.StepIconSuggester
import com.chorestar.app.data.model.Child
import com.chorestar.app.ui.CopyOutcome
import kotlinx.coroutines.launch

/**
 * Pick the kids to copy a chore or routine to. Every listed kid starts ticked
 * (the usual case is "they all do this"). Runs the copy and shows how it went.
 */
@Composable
fun CopyToKidsDialog(
    title: String,
    message: String,
    kids: List<Child>,
    itemName: String,
    onCopy: suspend (List<String>) -> CopyOutcome,
    onSeePremium: () -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var picked by remember { mutableStateOf(kids.map { it.id }.toSet()) }
    var busy by remember { mutableStateOf(false) }
    var outcome by remember { mutableStateOf<CopyOutcome?>(null) }
    val names = kids.associate { it.id.lowercase() to it.name }
    val and = { a: String, b: String -> context.getString(R.string.name_and, a, b) }

    val result: String? = when (val o = outcome) {
        is CopyOutcome.Done -> if (o.added == 0) context.getString(R.string.copy_nothing_new) else buildString {
            append(context.getString(R.string.copy_done, itemName, CopyToKids.nameList(o.kidIds.map { names[it.lowercase()] ?: "" }, and)))
        }
        is CopyOutcome.RoutineDone -> if (o.kidNames.isEmpty()) context.getString(R.string.copy_nothing_new) else buildString {
            append(context.getString(R.string.copy_done, itemName, CopyToKids.nameList(o.kidNames, and)))
            if (o.skippedNames.isNotEmpty()) append(" ").append(context.getString(R.string.copy_already_had, CopyToKids.nameList(o.skippedNames, and)))
            if (o.photosDropped > 0) append(" ").append(context.getString(R.string.copy_photos_dropped))
        }
        else -> null
    }

    if (result != null) {
        AlertDialog(
            onDismissRequest = onDismiss,
            text = { Text(result) },
            confirmButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.ok_9ce3b)) } },
        )
        return
    }

    AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        title = { Text(title) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Text(message, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(8.dp))
                if (kids.isEmpty()) Text(stringResource(R.string.copy_add_kid_first))
                kids.forEach { kid ->
                    val on = kid.id in picked
                    Row(
                        Modifier.fillMaxWidth().height(52.dp)
                            .toggleable(value = on, role = Role.Checkbox) { picked = if (it) picked + kid.id else picked - kid.id },
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(checked = on, onCheckedChange = null)
                        Spacer(Modifier.width(8.dp))
                        ChildAvatar(kid, 28.dp)
                        Spacer(Modifier.width(10.dp))
                        Text(kid.name, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurface)
                    }
                }
                when (val o = outcome) {
                    is CopyOutcome.Limit -> {
                        Spacer(Modifier.height(8.dp))
                        Text(stringResource(R.string.copy_limit, o.adding, o.limit), color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                        TextButton(onClick = { onDismiss(); onSeePremium() }) { Text(stringResource(R.string.see_premium)) }
                    }
                    is CopyOutcome.Failed -> {
                        Spacer(Modifier.height(8.dp))
                        Text(stringResource(R.string.copy_failed), color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                    }
                    else -> Unit
                }
            }
        },
        confirmButton = {
            TextButton(
                enabled = picked.isNotEmpty() && !busy,
                onClick = {
                    busy = true; outcome = null
                    val ids = kids.map { it.id }.filter { it in picked }
                    scope.launch { outcome = onCopy(ids); busy = false }
                },
            ) {
                if (busy) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                else Text(if (picked.size > 1) stringResource(R.string.copy_to_n_kids, picked.size) else stringResource(R.string.copy))
            }
        },
        dismissButton = { TextButton(onClick = onDismiss, enabled = !busy) { Text(stringResource(R.string.cancel)) } },
    )
}

/** Every step icon, to pick one by hand. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun StepIconPickerDialog(stepTitle: String, current: String, onPick: (String) -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stepTitle.ifBlank { stringResource(R.string.step_icon) }) },
        text = {
            FlowRow(
                Modifier.verticalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                StepIconSuggester.pickerIcons.forEach { (key, emoji) ->
                    val selected = emoji == current
                    Box(
                        Modifier.size(52.dp).clip(RoundedCornerShape(12.dp))
                            .background(if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant)
                            .border(if (selected) 2.dp else 0.dp, if (selected) MaterialTheme.colorScheme.primary else Color.Transparent, RoundedCornerShape(12.dp))
                            .clickable { onPick(emoji); onDismiss() }
                            .semantics { contentDescription = key.replace('-', ' '); this.selected = selected },
                        contentAlignment = Alignment.Center,
                    ) { Text(emoji, style = MaterialTheme.typography.headlineSmall) }
                }
            }
        },
        confirmButton = {},
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}
