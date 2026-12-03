package com.chorestar.app.ui.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.chorestar.app.R
import com.chorestar.app.data.ChoreStarRepository
import kotlinx.coroutines.launch

/**
 * Shown once after a first Continue with Google that had no family name typed:
 * the server named the family from the Google profile, so the parent picks a
 * real one. Skip keeps the guess.
 */
@Composable
fun NameFamilyDialog(repository: ChoreStarRepository) {
    val scope = rememberCoroutineScope()
    var name by remember { mutableStateOf("") }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = {},
        title = { Text(stringResource(R.string.name_family_title)) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.name_family_body))
                OutlinedTextField(
                    value = name, onValueChange = { name = it.take(100) },
                    label = { Text(stringResource(R.string.auth_family_name)) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
                    modifier = Modifier.fillMaxWidth().testTag("name-family-field"),
                )
                if (error) Text(stringResource(R.string.name_family_failed), color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
            }
        },
        confirmButton = {
            TextButton(enabled = !saving && name.isNotBlank(), onClick = {
                saving = true; error = false
                scope.launch {
                    runCatching { repository.saveFamilyName(name) }.onFailure { error = true }
                    saving = false
                }
            }) { Text(stringResource(if (saving) R.string.saving else R.string.save)) }
        },
        dismissButton = {
            TextButton(enabled = !saving, onClick = { repository.dismissFamilyNamePrompt() }) { Text(stringResource(R.string.skip_label)) }
        },
    )
}
