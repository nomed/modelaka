{{- define "modelaka.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- define "modelaka.fullname" -}}
{{- printf "%s-%s" .Release.Name (include "modelaka.name" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- define "modelaka.labels" -}}
app.kubernetes.io/name: {{ include "modelaka.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" }}
{{- end -}}
