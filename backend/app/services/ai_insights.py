"""
Servicio de insights inteligentes usando Claude API
Genera análisis y recomendaciones personalizadas basadas en datos del usuario
"""
from typing import List, Dict, Any, Optional
from anthropic import Anthropic
from app.config import settings
import json


class AIInsightsService:
    """Servicio para generar insights usando Claude API"""

    def __init__(self):
        self.enabled = settings.CLAUDE_API_KEY is not None
        if self.enabled:
            self.client = Anthropic(api_key=settings.CLAUDE_API_KEY)
        else:
            self.client = None

    def is_enabled(self) -> bool:
        """Verifica si el servicio está habilitado"""
        return self.enabled

    async def generar_insights_dashboard(
        self,
        metricas_dia: Dict[str, Any],
        metricas_semana: Dict[str, Any],
        proyectos: List[Dict[str, Any]],
        finanzas: Dict[str, Any],
        habitos: Dict[str, Any]
    ) -> List[Dict[str, str]]:
        """
        Genera insights inteligentes para el dashboard basándose en los datos del usuario
        """
        if not self.enabled:
            return self._generar_insights_fallback(metricas_dia, metricas_semana)

        try:
            # Preparar contexto para Claude
            contexto = self._preparar_contexto(
                metricas_dia, metricas_semana, proyectos, finanzas, habitos
            )

            # Llamar a Claude API
            message = self.client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=1024,
                messages=[
                    {
                        "role": "user",
                        "content": f"""Eres un asistente personal inteligente. Analiza estos datos del usuario y genera 3-4 insights breves y accionables en español.

Datos del usuario:
{contexto}

Responde SOLO con un JSON array de objetos con esta estructura:
[
  {{"tipo": "info|alerta|felicitacion|recomendacion", "emoji": "emoji", "mensaje": "texto breve"}}
]

Enfócate en:
1. Patrones importantes (buenas rachas, tendencias preocupantes)
2. Alertas sobre objetivos o proyectos que necesitan atención
3. Felicitaciones por logros recientes
4. Recomendaciones específicas y accionables

Sé conciso (máximo 100 caracteres por mensaje)."""
                    }
                ]
            )

            # Parsear respuesta
            respuesta_texto = message.content[0].text.strip()

            # Extraer JSON de la respuesta (puede venir con markdown)
            if "```json" in respuesta_texto:
                json_start = respuesta_texto.find("[")
                json_end = respuesta_texto.rfind("]") + 1
                respuesta_texto = respuesta_texto[json_start:json_end]
            elif "```" in respuesta_texto:
                respuesta_texto = respuesta_texto.replace("```", "").strip()

            insights = json.loads(respuesta_texto)
            return insights[:4]  # Máximo 4 insights

        except Exception as e:
            print(f"Error generando insights con Claude: {e}")
            # Fallback a insights basados en reglas
            return self._generar_insights_fallback(metricas_dia, metricas_semana)

    def _preparar_contexto(
        self,
        metricas_dia: Dict,
        metricas_semana: Dict,
        proyectos: List[Dict],
        finanzas: Dict,
        habitos: Dict
    ) -> str:
        """Prepara el contexto en formato legible para Claude"""
        contexto_parts = []

        # Métricas del día
        contexto_parts.append(f"HOY:")
        contexto_parts.append(f"- Eventos: {metricas_dia.get('eventos_hoy', 0)}")
        contexto_parts.append(f"- Balance: ${metricas_dia.get('balance_usd', 0):.2f}")
        contexto_parts.append(
            f"- Hábitos: {metricas_dia.get('habitos_completados', 0)}/{metricas_dia.get('habitos_totales', 0)}"
        )

        # Métricas semanales
        contexto_parts.append(f"\nESTA SEMANA:")
        contexto_parts.append(f"- Productividad: {metricas_semana.get('productividad', 0)}%")
        contexto_parts.append(f"- Días de ejercicio: {metricas_semana.get('dias_ejercicio', 0)}")
        contexto_parts.append(f"- Gastos: ${metricas_semana.get('gastos_totales', 0):.2f}")
        contexto_parts.append(f"- Progreso objetivos: {metricas_semana.get('progreso_objetivos', 0)}%")

        # Proyectos
        if proyectos:
            contexto_parts.append(f"\nPROYECTOS ACTIVOS: {len(proyectos)}")
            for p in proyectos[:3]:  # Solo primeros 3
                contexto_parts.append(f"- {p.get('nombre', '')}: {p.get('progreso', 0)}%")

        # Finanzas
        if finanzas:
            contexto_parts.append(f"\nFINANZAS:")
            contexto_parts.append(f"- Balance total: ${finanzas.get('balance_total', 0):.2f}")
            contexto_parts.append(f"- Gastos mes: ${finanzas.get('gastos_mes', 0):.2f}")

        # Hábitos
        if habitos:
            contexto_parts.append(f"\nHÁBITOS:")
            contexto_parts.append(f"- Racha promedio: {habitos.get('racha_promedio', 0)}")
            contexto_parts.append(f"- Completados hoy: {habitos.get('completados_hoy', 0)}")

        return "\n".join(contexto_parts)

    def _generar_insights_fallback(
        self,
        metricas_dia: Dict,
        metricas_semana: Dict
    ) -> List[Dict[str, str]]:
        """Genera insights básicos sin usar Claude (fallback)"""
        insights = []

        # Insight sobre hábitos
        habitos_completados = metricas_dia.get('habitos_completados', 0)
        habitos_totales = metricas_dia.get('habitos_totales', 0)
        if habitos_totales > 0:
            porcentaje_habitos = (habitos_completados / habitos_totales) * 100
            if porcentaje_habitos == 100:
                insights.append({
                    "tipo": "felicitacion",
                    "emoji": "🎉",
                    "mensaje": "¡Completaste todos tus hábitos hoy!"
                })
            elif porcentaje_habitos < 50:
                insights.append({
                    "tipo": "recomendacion",
                    "emoji": "💪",
                    "mensaje": f"Te quedan {habitos_totales - habitos_completados} hábitos por completar hoy"
                })

        # Insight sobre productividad
        productividad = metricas_semana.get('productividad', 0)
        if productividad > 80:
            insights.append({
                "tipo": "felicitacion",
                "emoji": "🚀",
                "mensaje": f"Excelente productividad esta semana: {productividad}%"
            })
        elif productividad < 30:
            insights.append({
                "tipo": "recomendacion",
                "emoji": "📊",
                "mensaje": "Considera priorizar tus tareas pendientes"
            })

        # Insight sobre ejercicio
        dias_ejercicio = metricas_semana.get('dias_ejercicio', 0)
        if dias_ejercicio >= 3:
            insights.append({
                "tipo": "felicitacion",
                "emoji": "💪",
                "mensaje": f"¡Excelente! {dias_ejercicio} días de ejercicio esta semana"
            })

        # Si no hay insights, agregar uno genérico
        if not insights:
            insights.append({
                "tipo": "info",
                "emoji": "📊",
                "mensaje": "Sigue registrando tu progreso diario para recibir mejores insights"
            })

        return insights[:3]


# Instancia global del servicio
ai_insights_service = AIInsightsService()
