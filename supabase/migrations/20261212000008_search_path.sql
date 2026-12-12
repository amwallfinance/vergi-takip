-- Güvenlik denetimi (function_search_path_mutable): tüm fonksiyonların search_path'i sabit olsun
alter function public.guncelleme_zamani() set search_path = public;
alter function public.eposta_kucuk() set search_path = public;
